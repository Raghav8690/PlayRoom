import {hydrateRoot} from 'react-dom/client'
import {Hub} from './Hub'
import {dismissBootLoader} from '../loader/PlayRoomLoader'
import '@fontsource/archivo-black/latin.css'
import '@fontsource-variable/nunito'
import './hub.css'

const invites = new URLSearchParams(location.search).getAll('room')
if (invites.length === 1 && /^[A-Za-z2-9]{6}$/.test(invites[0])) {
  location.replace('/games/fake-expert/?room=' + invites[0].toUpperCase())
} else {
  hydrateRoot(document.getElementById('root')!,<Hub/>)
  // Delayed splash: removed immediately if hydration was fast, shown only
  // when loading took longer than the delay built into the static markup.
  dismissBootLoader({showAfterMs:450})
}
