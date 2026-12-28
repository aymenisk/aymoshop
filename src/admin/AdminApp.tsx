import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import '../admin.css'
import { supabase } from '../lib/supabase'
import { useMode } from '../lib/store'
import { ToastProvider, useToast } from './ui'
import Dashboard from './Dashboard'
import Orders from './Orders'
import Products from './Products'
import ProductEditor from './ProductEditor'
import Categories from './Categories'
import Delivery from './Delivery'
import Pixels from './Pixels'
import SettingsPage from './SettingsPage'
import Design from './Design'
import CheckoutPage from './CheckoutPage'
import Integrations from './Integrations'
import Shipping from './Shipping'

const NAV: [string, string, string][] = [
  ['', '📊', 'الرئيسية'],
  ['orders', '📦', 'الطلبات'],
  ['products', '👕', 'المنتجات'],
  ['categories', '🗂️', 'التصنيفات'],
  ['delivery', '💰', 'أسعار التوصيل'],
  ['shipping', '🚚', 'شركات التوصيل'],
  ['pixels', '🎯', 'البيكسل'],
  ['checkout', '📝', 'فورم الطلب'],
  ['design', '🎨', 'التصميم'],
  ['settings', '⚙️', 'الإعدادات'],
  ['integrations', '🔗', 'الربط'],
]
const storeUrl = () => location.pathname + location.search.replace(/[?&]code=[^&]*/, '') + '#/'

function Login({ recovery }: { recovery: boolean }) {
  const [tab, setTab] = useState<'in' | 'up' | 'reset'>('in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null)
  const redirect = location.origin + location.pathname

  async function go(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    if (recovery) {
      const { error } = await supabase.auth.updateUser({ password: pw })
      setMsg(error ? { t: error.message } : { t: 'تبدّلت كلمة السر ✓', ok: true })
    } else if (tab === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw })
      if (error) setMsg({ t: /confirm/i.test(error.message) ? 'لازم تأكد الإيميل تاعك قبل (شوف البريد)' : 'الإيميل ولا كلمة السر غالطين' })
    } else if (tab === 'up') {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pw, options: { emailRedirectTo: redirect } })
      if (error) setMsg({ t: error.message })
      else if (!data.session) setMsg({ t: 'بعثنالك إيميل تأكيد. افتحو واضغط على الرابط، ومن بعد ادخل.', ok: true })
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirect })
      setMsg(error ? { t: error.message } : { t: 'إذا الإيميل كاين، بعثنالك رابط باش تبدّل كلمة السر.', ok: true })
    }
    setBusy(false)
  }
  return (
    <div className="login">
      <form className="login-card" onSubmit={go}>
        <img src="logo-256.webp" alt="" />
        <h1>لوحة التحكم</h1>
        {!recovery && (
          <div className="seg">
            <button type="button" className={tab === 'in' ? 'on' : ''} onClick={() => setTab('in')}>دخول</button>
            <button type="button" className={tab === 'up' ? 'on' : ''} onClick={() => setTab('up')}>حساب جديد</button>
          </div>
        )}
        {!recovery && <label><span>الإيميل</span><input type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>}
        {tab !== 'reset' && <label><span>{recovery ? 'كلمة السر الجديدة' : 'كلمة السر'}</span><input type="password" dir="ltr" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={tab === 'in' ? 'current-password' : 'new-password'} /></label>}
        {msg && <p className={'small ' + (msg.ok ? 'good' : 'bad')}>{msg.t}</p>}
        <button className="b1" disabled={busy}>{busy ? '…' : recovery ? 'حفظ' : tab === 'in' ? 'دخول' : tab === 'up' ? 'إنشاء الحساب' : 'ابعث الرابط'}</button>
        {!recovery && <button type="button" className="link" onClick={() => setTab(tab === 'reset' ? 'in' : 'reset')}>{tab === 'reset' ? 'رجوع' : 'نسيت كلمة السر؟'}</button>}
        <a className="link" href={storeUrl()}>← رجوع للمتجر</a>
      </form>
    </div>
  )
}

function Shell({ session }: { session: Session }) {
  const [menu, setMenu] = useState(false)
  const { mode, toggleMode } = useMode()
  const loc = useLocation()
  const toast = useToast()
  useEffect(() => setMenu(false), [loc.pathname])
  useEffect(() => { document.documentElement.dataset.mode = mode }, [mode])
  return (
    <div className={'adm' + (menu ? ' menu-open' : '')}>
      <aside>
        <div className="brand"><img src="logo-256.webp" alt="" />Aymo <small>Admin</small></div>
        <nav>
          {NAV.map(([to, ic, l]) => <NavLink key={to} to={`/admin/${to}`} end={to === ''}><span>{ic}</span>{l}</NavLink>)}
        </nav>
        <div className="side-foot">
          <a href={storeUrl()} target="_blank" rel="noreferrer">🛍️ شوف المتجر</a>
          <button onClick={toggleMode}>{mode === 'dark' ? '☀️ الوضع النهاري' : '🌙 الوضع الليلي'}</button>
          <button onClick={async () => { await supabase.auth.signOut(); toast('خرجت ✓') }}>🚪 خروج</button>
        </div>
      </aside>
      <div className="side-bg" onClick={() => setMenu(false)} />
      <div className="main">
        <div className="topbar">
          <button className="burger" onClick={() => setMenu(true)} aria-label="القائمة">☰</button>
          <span className="who" dir="ltr">{session.user.email}</span>
          <button className="mode-btn" onClick={toggleMode} aria-label="الوضع">{mode === 'dark' ? '☀️' : '🌙'}</button>
        </div>
        <div className="page">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<Orders />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductEditor />} />
            <Route path="products/:id" element={<ProductEditor />} />
            <Route path="categories" element={<Categories />} />
            <Route path="delivery" element={<Delivery />} />
            <Route path="shipping" element={<Shipping />} />
            <Route path="pixels" element={<Pixels />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="design" element={<Design />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="integrations" element={<Integrations />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}

export default function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [admin, setAdmin] = useState<boolean | undefined>(undefined)
  const [recovery, setRecovery] = useState(false)
  const { mode } = useMode()
  useEffect(() => { document.documentElement.dataset.mode = mode }, [mode])

  useEffect(() => {
    document.title = 'لوحة التحكم — Aymo Shop'
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((ev, s) => {
      if (ev === 'PASSWORD_RECOVERY') setRecovery(true)
      if (ev === 'USER_UPDATED') setRecovery(false)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) { setAdmin(undefined); return }
    ;(async () => {
      const { data } = await supabase.rpc('is_admin')
      if (data) return setAdmin(true)
      const { data: c } = await supabase.rpc('claim_admin')
      setAdmin(!!c)
    })()
  }, [session?.user.id])

  let body
  if (session === undefined || (session && admin === undefined)) body = <div className="adm-boot">…</div>
  else if (!session || recovery) body = <Login recovery={recovery} />
  else if (!admin) body = (
    <div className="login"><div className="login-card">
      <img src="logo-256.webp" alt="" />
      <p>هاد الحساب (<b dir="ltr">{session.user.email}</b>) ما عندوش صلاحية الدخول للوحة التحكم.</p>
      <button className="b1" onClick={() => supabase.auth.signOut()}>خروج</button>
    </div></div>
  )
  else body = <Shell session={session} />
  return <ToastProvider>{body}</ToastProvider>
}
