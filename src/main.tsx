import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/space-grotesk/wght.css'
import '@fontsource-variable/inter/wght.css'
import './styles.css'
import { App } from './App'

const root = document.getElementById('root')!
// The build writes the page into index.html (scripts/prerender.mjs). The dev server starts empty.
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
