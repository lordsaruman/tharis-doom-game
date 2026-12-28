import {readFileSync} from 'node:fs'
import {lobbyMiddleware} from './server/lobby.mjs'
import {defineConfig} from 'vite'
const demo=JSON.parse(readFileSync('public/identity.json','utf8')).mode==='demo'
export default defineConfig({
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
})
