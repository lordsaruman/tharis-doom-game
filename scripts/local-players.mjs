import {build,preview} from 'vite'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {liveCatalog} from './sync-library.mjs'
import {lobbyMiddleware} from '../server/lobby.mjs'

// Pass the manager's public Web configuration module, never a service account.
const {default:web}=await import(pathToFileURL(resolve(process.argv[2])).href)
const {projectId,apiKey,appId,authDomain}=web
const config={projectId,apiKey,appId,authDomain,mode:'firebase',playerRegistration:true}
// Same isolated training engine as server/lan.mjs. No rewards or ranking writes.
const settings={configFile:false,define:{__HOSTED_CATALOG__:'false',__PROFILE_TRIAL__:'null'},build:{outDir:'node_modules/.beta-local'},logLevel:'error'}
await build(settings)
await preview({...settings,preview:{host:'127.0.0.1',port:5200,strictPort:true},plugins:[{
 name:'local-account',
 configurePreviewServer(server){
  server.middlewares.use('/identity.json',(req,res)=>{
   res.setHeader('Content-Type','application/json')
   res.setHeader('Cache-Control','no-store')
   res.end(JSON.stringify(config))
  })
  server.middlewares.use('/api/duels',lobbyMiddleware(true,'V6'))
  server.middlewares.use(liveCatalog(server.config.root))
 }
}]})
