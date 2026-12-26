import {defineConfig} from 'vite'
export default defineConfig({
 plugins:[{
  name:'tharis-library-preview',
  async configurePreviewServer(server){
   const {liveCatalog}=await import('./scripts/sync-library.mjs')
   server.middlewares.use(liveCatalog(server.config.root))
  }
 }]
})
