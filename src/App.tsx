import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { I18nProvider } from './lib/i18n'
import { CartProvider } from './lib/cart'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Home } from './pages/Home'
import { Shop } from './pages/Shop'
import { ProductPage } from './pages/ProductPage'
import { Cart } from './pages/Cart'
import { ThankYou } from './pages/ThankYou'

const Admin = lazy(() => import('./pages/admin/Admin').then((m) => ({ default: m.Admin })))

export default function App() {
  return (
    <I18nProvider>
      <CartProvider>
        <HashRouter>
          <Header />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/boutique" element={<Shop />} />
              <Route path="/produit/:slug" element={<ProductPage />} />
              <Route path="/panier" element={<Cart />} />
              <Route path="/merci" element={<ThankYou />} />
              <Route path="/admin" element={<Suspense fallback={<div className="container section">…</div>}><Admin /></Suspense>} />
              <Route path="*" element={<Home />} />
            </Routes>
          </main>
          <Footer />
        </HashRouter>
      </CartProvider>
    </I18nProvider>
  )
}
