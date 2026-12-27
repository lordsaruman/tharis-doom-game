import {defineConfig} from 'vite'
export default defineConfig({
 define:{__HOSTED_CATALOG__:JSON.stringify(process.env.VERCEL_ENV==='preview')},
 plugins:[{
  name:'tharis-library-preview',
  async configurePreviewServer(server){
   const {liveCatalog}=await import('./scripts/sync-library.mjs')
   server.middlewares.use(liveCatalog(server.config.root))
  }
 }]
})
