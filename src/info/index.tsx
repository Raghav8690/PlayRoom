import {createRoot} from 'react-dom/client'
import {InfoRoute} from './content'
import '@fontsource/archivo-black/latin.css'
import '@fontsource-variable/nunito'
import '@fontsource-variable/fredoka'

const path = location.pathname.endsWith('/') ? location.pathname : location.pathname + '/'
createRoot(document.getElementById('root')!).render(<InfoRoute path={path}/>)
