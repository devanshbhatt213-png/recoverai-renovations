import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'

import { ToastProvider } from './components/ui'
import { Landing } from './landing/Landing'
import { StoreProvider } from './lib/store'
import { Workspace } from './workspace/Workspace'

function ScrollReset() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

export function App() {
  return (
    <HashRouter>
      <StoreProvider>
        <ToastProvider>
          <ScrollReset />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/app" element={<Workspace />} />
            <Route path="/app/:section" element={<Workspace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </StoreProvider>
    </HashRouter>
  )
}
