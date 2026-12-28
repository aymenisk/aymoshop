import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import './store.css'
import { StoreProvider } from './lib/store'
import Layout from './store/Layout'
import Home from './store/Home'
import CategoryPage from './store/CategoryPage'
import ProductPage from './store/ProductPage'
import Thanks from './store/Thanks'

const AdminApp = lazy(() => import('./admin/AdminApp'))

// coming back from the e-mail confirmation link (?code=…): open the admin
if (/[?&]code=/.test(location.search) && !location.hash.startsWith('#/admin')) {
  history.replaceState(null, '', location.pathname + location.search + '#/admin')
}

function Shop() {
  return (
    <StoreProvider>
      <Layout>
        <Routes>
          <Route index element={<Home />} />
          <Route path="c/:slug" element={<CategoryPage />} />
          <Route path="p/:slug" element={<ProductPage />} />
          <Route path="merci/:id" element={<Thanks />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Layout>
    </StoreProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<div className="adm-boot">…</div>}><AdminApp /></Suspense>} />
        <Route path="/*" element={<Shop />} />
      </Routes>
    </HashRouter>
  </StrictMode>,
)
