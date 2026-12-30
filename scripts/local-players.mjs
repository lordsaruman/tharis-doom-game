import {build,preview} from 'vite'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {liveCatalog} from './sync-library.mjs'
import {lobbyMiddleware} from '../server/lobby.mjs'
import {productionIdentity} from '../server/beta.mjs'
import {activationRoute,playerStore} from '../server/local-players.mjs'

// Pass the manager's public Web configuration module, never a service account.
const {default:web}=await import(pathToFileURL(resolve(process.argv[2])).href)
const {projectId,apiKey,appId,authDomain}=web
const config={projectId,apiKey,appId,authDomain,mode:'firebase',playerRegistration:true,localActivation:true}
const identity=productionIdentity(config)
const settings={configFile:false,build:{outDir:'node_modules/.auth-local-003'},logLevel:'error'}
await build(settings)
await preview({...settings,preview:{host:'127.0.0.1',port:5190,strictPort:true},plugins:[{
 name:'local-account',
 configurePreviewServer(server){
  const store=playerStore(join(homedir(),'.tharis-doom','local-players'))
  server.httpServer.once('close',()=>store.close())
  server.middlewares.use('/identity.json',(req,res)=>{
   res.setHeader('Content-Type','application/json')
   res.setHeader('Cache-Control','no-store')
   res.end(JSON.stringify(config))
  })
  server.middlewares.use('/api/activate-player',activationRoute(identity,store,'http://127.0.0.1:5190'))
  server.middlewares.use('/api/duels',lobbyMiddleware(false))
  server.middlewares.use(liveCatalog(server.config.root))
 }
}]})
