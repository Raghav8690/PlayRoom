import {useEffect,useState} from 'react'
import {path,type Cut} from './rules.ts'
import type {Shape} from './shapes.ts'
import {scoreCard} from './paint.ts'

export function Share({shape,result,total,seed,single,version}:{
  shape:Shape; result:Cut; total:number; seed:number; single:boolean; version:1|2
}) {
  const [image,setImage]=useState<{file:File,url:string}>()
  const [message,setMessage]=useState('')
  const url=location.origin+path(seed,single,total,version)
  useEffect(()=>{
    let active=true, source=''
    scoreCard(shape,result,total,seed,single).then(file=>{
      if(!active || !file) return
      source=URL.createObjectURL(file)
      setImage({file,url:source})
    }).catch(()=>{if(active) setMessage('Image unavailable. You can still copy the link.')})
    return ()=>{active=false; if(source) URL.revokeObjectURL(source)}
  },[shape,result,total,seed,single])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Challenge link copied.')
    } catch {setMessage(url)}
  }
  async function share() {
    if(!navigator.share) return copy()
    const data={title:'Perfect Cut',url,
      text:'I scored '+total.toFixed(2)+'/'+(single?100:500)+' in Perfect Cut. Can you beat it?'}
    const files=image && [image.file]
    try {
      if(files && navigator.canShare?.({...data,files})) await navigator.share({...data,files})
      else await navigator.share(data)
    } catch(error) {
      if((error as Error).name!=='AbortError') await copy()
    }
  }
  return <div className="share">
    <button onClick={share}>Challenge a friend</button>
    <div>
      <button onClick={copy}>Copy link</button>
      {image && <a href={image.url} download={image.file.name}>Save image</a>}
    </div>
    <output>{message}</output>
  </div>
}
