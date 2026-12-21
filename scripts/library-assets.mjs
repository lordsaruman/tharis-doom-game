import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
for(const [path,size,hash] of [
 ['public/library/arc.webp',288648,'6fd903d11b9a265b041d570c40c74079f978f4661395bbbd7851d7e93a2eb42a'],
 ['reference/LIB-V02.png',2766979,'ad409d668682bb6bcbace7f09966d0b801c93e7598457bb9d401f3e70b4345e3']
]){
 const b=readFileSync(path)
 if(b.length!==size||createHash('sha256').update(b).digest('hex')!==hash)throw Error(path)
 console.log(path,hash)
}
