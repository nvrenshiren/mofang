import './global.css'
import { createRoot } from 'react-dom/client'
import { StoreProvider } from './store/StoreProvider'
import Workspace from './pages/practice'

createRoot(document.getElementById('app')!).render(
  <StoreProvider>
    <Workspace />
  </StoreProvider>,
)
