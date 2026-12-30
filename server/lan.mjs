import {createServer} from 'node:http'
import {createReadStream,readFileSync,statSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import {lobbyMiddleware} from './lobby.mjs'

// Private Ethernet serves guests. Only loopback may opt into the existing Firebase client.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
function identityConfig(){
 const source=execFileSync('git',['-C','..','show','ce1084510468f11044c26690d11cc06e8dafe23c:identity-v1/firebase-config.mjs'])
 if(createHash('sha256').update(source).digest('hex')!=='54a3abe7b6700835b0d565282ff56e487053491654724fef770107cd72c6b903')throw Error('Configuração pública inesperada')
 const fields=Object.fromEntries([...source.toString().matchAll(/(apiKey|authDomain|projectId|appId):['"]([^'"]+)['"]/g)].map(([,k,v])=>[k,v]))
 if(fields.projectId!=='tharis-doom-identity'||Object.keys(fields).length!==4)throw Error('Configuração incompleta')
 return JSON.stringify({mode:'firebase',...fields})
}
const host=process.argv[2], port=Number(process.argv[3]||4287)
if(!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)||!/^\d+\.\d+\.\d+\.\d+$/.test(host))throw Error('Use o IPv4 privado da interface doméstica.')
const root=resolve(process.argv.includes('--art')?'dist-art':process.argv.includes('--uxb')?'dist-uxb':process.argv.includes('--quick')?'dist-quick':process.argv.includes('--v6')?'dist-v6':process.argv.includes('--castles')?'dist-castles':process.argv.includes('--prepared')?'dist-prepared':'dist')
if(JSON.parse(readFileSync(resolve(root,'identity.json'),'utf8')).mode!=='demo')throw Error('Somente demonstração')
const prefix=host.slice(0,host.lastIndexOf('.')+1)
const lobby=lobbyMiddleware(true,process.argv.includes('--classic')?'classic':'V6')
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.webp':'image/webp','.json':'application/json','.webm':'video/webm','.svg':'image/svg+xml','.woff2':'font/woff2'}
function serve(ip,endpoint,identity){
createServer((req,res)=>{
 const fail=status=>{res.writeHead(status);res.end()}
 if((identity?req.socket.remoteAddress!=='127.0.0.1':!req.socket.remoteAddress.startsWith(prefix))||req.headers.host!==ip+':'+endpoint)return fail(403)
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',(identity?"connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com; ":'')+"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 if(identity&&req.url==='/identity.json'){
  res.setHeader('Content-Type','application/json')
  return res.end(identity)
 }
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
}).listen(endpoint,ip,()=>console.log('Tharis http://'+ip+':'+endpoint+'/'))
}
if(process.argv[4]==='--account')serve('127.0.0.1',port+1,identityConfig())
serve(host,port,null)
