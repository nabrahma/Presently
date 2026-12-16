import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { UpdatePrompt } from './components/UpdatePrompt'
import { StoreProvider } from './lib/store'
import './index.css'

const container = document.getElementById('root')
if (!container) throw new Error('Root element is missing from the document.')

createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <StoreProvider>
            <App />
            <UpdatePrompt />
            <Toaster
              position="top-center"
              offset={16}
              toastOptions={{
                actionButtonStyle: { borderRadius: 0 },
                // Toasts read from the app's tokens rather than shipping a
                // second palette that would ignore the theme.
                style: {
                  background: 'var(--color-night-raised)',
                  color: 'var(--color-snow)',
                  border: '1px solid var(--color-night-line)',
                  borderRadius: 0,
                  boxShadow: '3px 3px var(--color-violet)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.88rem',
                  fontWeight: 600
                }
              }}
            />
          </StoreProvider>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  </StrictMode>
)
