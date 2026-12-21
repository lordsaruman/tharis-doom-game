import type {SupabaseClient} from '@supabase/supabase-js'

export type Account={id:string,name:string}
export async function provider():Promise<SupabaseClient|null>{
 const response=await fetch('/identity.json',{cache:'no-store',redirect:'error'})
 if(!response.ok)throw Error()
 const config=await response.json()
 if(config.mode==='demo')return null
 if(config.mode!=='supabase'||typeof config.url!=='string'||
    !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||
    typeof config.publishableKey!=='string'||!/^sb_publishable_[\w-]+$/.test(config.publishableKey))throw Error()
 const {createClient}=await import('@supabase/supabase-js')
 return createClient(config.url,config.publishableKey,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
 })
}
