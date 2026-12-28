import {createServer} from 'node:http'
import {createReadStream,readFileSync,statSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import {lobbyMiddleware} from './lobby.mjs'

// One IPv4 interface on a trusted home /24, static demo only, no dev tools.
const host=process.argv[2], port=Number(process.argv[3]||4287)
if(!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)||!/^\d+\.\d+\.\d+\.\d+$/.test(host))throw Error('Use o IPv4 privado da interface doméstica.')
const root=resolve('dist')
if(JSON.parse(readFileSync(resolve(root,'identity.json'),'utf8')).mode!=='demo')throw Error('Somente demonstração')
const prefix=host.slice(0,host.lastIndexOf('.')+1)
const lobby=lobbyMiddleware(true)
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.webp':'image/webp','.json':'application/json','.webm':'video/webm','.svg':'image/svg+xml','.woff2':'font/woff2'}
createServer((req,res)=>{
 const fail=status=>{res.writeHead(status);res.end()}
 if(!req.socket.remoteAddress.startsWith(prefix)||req.headers.host!==host+':'+port)return fail(403)
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 if(req.url==='/api/duels')return lobby(req,res)
 if(!['GET','HEAD'].includes(req.method))return fail(405)
 let path
 try{path=decodeURIComponent(req.url.split('?')[0])}catch{return fail(400)}
 if(path==='/')path='/index.html'
 if(!/^\/[a-zA-Z0-9_ .\-\/]+$/.test(path)||path.includes('..')||path.includes('/.'))return fail(404)
 const file=resolve(root,'.'+path),type=types[extname(file)]
 if(!file.startsWith(root+sep)||!type||!statSync(file,{throwIfNoEntry:false})?.isFile())return fail(404)
 res.setHeader('Content-Type',type)
 if(req.method==='HEAD')return res.end()
 createReadStream(file).on('error',()=>res.destroy()).pipe(res)
}).listen(port,host,()=>console.log('Tharis LAN http://'+host+':'+port+'/'))
