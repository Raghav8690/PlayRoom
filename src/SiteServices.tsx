import {useEffect} from 'react'
import {ConsentBanner} from './ConsentBanner'
import {loadAdSense} from './ads'

// Mounted once per page (hub, every game, info pages). Loads AdSense if a
// publisher ID has been configured, and renders the consent banner.
export function SiteServices() {
  useEffect(()=>{loadAdSense()},[])
  return <ConsentBanner/>
}
