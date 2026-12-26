import {test,expect} from '@playwright/test'
import {gallery} from '../scripts/sync-library.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

test('Galeria central entrega o PNG da Forja sem redesenho',async()=>{
 const {asset}=JSON.parse(readFileSync('public/catalog/index.json','utf8')).cards[0]
 const png=readFileSync('public/catalog/'+asset+'.png')
 const card={renderVersion:'td-card-v1',galleryImageAsset:'artes/'+asset+'.png'}
 const output=await gallery(card,async(path:string)=>{expect(path).toBe(card.galleryImageAsset);return png})
 expect(output.png).toBe(png)
 expect(output.asset).toBe(createHash('sha256').update(png).digest('hex'))
 await expect(gallery(card,async()=>Buffer.from('corrupt'))).rejects.toThrow()
 await expect(gallery({...card,renderVersion:'future'},async()=>png)).rejects.toThrow()
 expect(await gallery({},async()=>png)).toBeUndefined()
})
