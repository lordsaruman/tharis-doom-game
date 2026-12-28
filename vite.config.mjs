import {lobbyMiddleware} from './server/lobby.mjs'
import {defineConfig} from 'vite'
export default defineConfig({
 plugins:[{
  name:'tharis-native-lobby',
  configureServer(server){server.middlewares.use('/api/duels',lobbyMiddleware())},
  configurePreviewServer(server){server.middlewares.use('/api/duels',lobbyMiddleware())}
 },{
  name:'tharis-library-preview',
  async configurePreviewServer(server){
   const {liveCatalog}=await import('./scripts/sync-library.mjs')
   server.middlewares.use(liveCatalog(server.config.root))
  }
 }]
})
