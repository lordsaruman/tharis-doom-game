import {runtime} from '../server/firebase.mjs'

export default async function profile(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Vary','Authorization')
 if(req.method!=='POST')return res.status(405).end()
 const token=/^Bearer ([^\s]+)$/.exec(req.headers.authorization??'')?.[1]
 if(!token)return res.status(401).end()
 const body=req.body
 if(!body||Object.keys(body).length!==1||!['profile','creator'].includes(body.action))return res.status(400).end()
 try{
  const api=runtime()
  if(!api)return res.status(503).end()
  return res.status(200).json(await api(token,body.action))
 }catch(error){
  return res.status(error?.status===403?403:503).end()
 }
}
