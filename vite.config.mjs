import {readFileSync} from 'node:fs'
import {lobbyMiddleware} from './server/lobby.mjs'
import {defineConfig} from 'vite'
const demo=JSON.parse(readFileSync('public/identity.json','utf8')).mode==='demo'
export default defineConfig(async ({command})=>{
 const preview=process.env.VERCEL_ENV==='preview'&&['codex/profile-003','beta/consolidado'].includes(process.env.VERCEL_GIT_COMMIT_REF)&&process.env.PROFILE_N3==='1'
 const local=command==='serve'&&!process.env.VERCEL_ENV
 let frames=null
 if(preview||local){
  const {simulate,memory,matchFrames}=await import('./scripts/progression-fixture.mjs')
  await simulate(memory())
  frames=await matchFrames()
 }
 return {
 define:{__HOSTED_CATALOG__:JSON.stringify(process.env.VERCEL_ENV==='preview'),__PROFILE_TRIAL__:JSON.stringify(frames)},
 plugins:[{
  name:'tharis-native-lobby',
  configureServer(server){server.middlewares.use('/api/duels',lobbyMiddleware(demo))},
  configurePreviewServer(server){server.middlewares.use('/api/duels',lobbyMiddleware(demo))}
 },{
  name:'tharis-library-preview',
  async configurePreviewServer(server){
   const {liveCatalog}=await import('./scripts/sync-library.mjs')
   server.middlewares.use(liveCatalog(server.config.root))
  }
 }]
 }
})
