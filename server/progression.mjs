// Server only. Never accept a caller-provided UID, point value or completion flag.
export const sources = Object.freeze(Object.fromEntries(
  'pvp pve tutorial missions achievements collection campaigns events tournaments expeditions cooperation guilds'.split(' ')
    .map(id => [id, Object.freeze({version:1, enabled:false})])
))
const valid = key => typeof key === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(key)
function requireValid(ok) { if(!ok) throw Error('Operação não autorizada') }
function add(a=0,b=0) {
  requireValid([a,b,a+b].every(n=>Number.isSafeInteger(n)&&n>=0))
  return a+b
}
export function experimental(xp) {
  add(xp)
  // cumulative cost of k levels = 25 k (k + 3)
  const k=Math.floor((Math.sqrt(9+4*xp/25)-3)/2)
  return {level:k+1,progress:xp-25*k*(k+3),target:100+50*k}
}

export function service({db,auth,ownerUid,isOwner=uid=>uid===ownerUid,clock,registry=sources,definitions=[]}) {
  async function identity(token) {
    const user=await auth.verifyIdToken(token,true)
    requireValid(user.email_verified===true && valid(user.uid) && user.firebase?.sign_in_provider!=='anonymous')
    return user.uid
  }
  return {
    async read(token,includeAccess=false) {
      const uid=await identity(token)
      const data=(await db.doc('player_progression/'+uid).get()).data()
      requireValid(!data||data.uid===uid)
      return includeAccess?{data,creatorAvailable:isOwner(uid)}:data??null
    },
    async creator(token) {
      const uid=await identity(token)
      const allowed=isOwner(uid)
      await db.collection('admin_audit_log').add({uid,allowed,action:'creator.read',at:clock()})
      if(!allowed)throw Object.assign(new Error('Denied'),{status:403})
      return Object.keys(sources).map(id=>({id,version:registry[id]?.version??1,enabled:registry[id]?.enabled===true}))
    },
    async process(token,source,id) {
      const uid=await identity(token)
      requireValid(valid(id)&&Object.hasOwn(sources,source))
      const rule=registry[source]
      requireValid(rule?.enabled===true && Number.isSafeInteger(rule.version))
      const root='player_progression/'+uid
      const profile=db.doc(root), ledger=db.doc(root+'/xp_events/'+source+'.'+id)
      return db.runTransaction(async tx=>{
        if((await tx.get(ledger)).exists)return false
        // Adapter resolves an immutable, server-owned game record in this transaction.
        const e=await rule.resolve(tx,id)
        requireValid(e?.uid===uid && e.domain==='player' && e.mode==='live' &&
          e.kind==='gameplay' && e.final===true && e.eligible===true)
        const p=(await tx.get(profile)).data()??{}
        requireValid(!Object.keys(p).length||p.uid===uid)
        const grants=[]
        for(const axis of ['xp','ranking','achievementPoints'])p[axis]=add(p[axis],rule[axis])
        for(const axis of ['faction','season']){
          if(!rule[axis])continue
          const key=e[axis]
          requireValid(valid(key))
          const map=p[axis]??={}
          map[key]=add(map[key],rule[axis])
        }
        for(const d of definitions){
          if(d.source!==source||!d.enabled)continue
          requireValid(['missions','achievements','levels'].includes(d.type)&&valid(d.id)&&add(d.goal)>0)
          const map=p[d.type]??={}
          if(map[d.id]>=d.goal)continue
          map[d.id]=d.type==='levels'?experimental(p.xp).level:add(map[d.id],1)
          if(map[d.id]<d.goal||!d.cosmetic)continue
          requireValid(valid(d.cosmetic))
          const claim=db.doc(root+'/reward_claims/'+d.type+'.'+d.id)
          if(!(await tx.get(claim)).exists)grants.push({claim,cosmetic:d.cosmetic})
        }
        for(const {claim,cosmetic} of grants){
          tx.create(claim,{cosmetic,id,source})
          p.cosmetics=[...new Set([...(p.cosmetics??[]),cosmetic])]
        }
        tx.create(ledger,{uid,source,id,version:rule.version,at:clock(),xp:rule.xp??0})
        tx.set(profile,{...p,uid})
        return true
      })
    }
  }
}
