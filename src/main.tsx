import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@fontsource/italiana/400.css'
import '@fontsource/pinyon-script/400.css'
import '@fontsource-variable/oswald/wght.css'
import './labs.css'
import './story.css'
import './space.css'
import './finish.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
