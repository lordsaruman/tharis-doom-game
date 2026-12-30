import fields from './fieldAssets.json'
export function fieldArt(key:string){
 const asset=(fields as Record<string,string>)[key]
 return asset&&matchMedia('(min-width:841px) and (orientation:landscape)').matches
  ?'/field/'+asset:'/catalog/'+key+'.png'
}
