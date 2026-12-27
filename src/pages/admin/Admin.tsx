import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import { AdminOrders } from './AdminOrders'
import { AdminProducts } from './AdminProducts'
import { AdminShipping } from './AdminShipping'

type Tab = 'orders' | 'products' | 'shipping'

export function Admin() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [tab, setTab] = useState<Tab>('orders')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return setIsAdmin(null)
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(!!data))
  }, [session])

  useEffect(() => {
    document.documentElement.dir = 'ltr'
  }, [])

  if (session === undefined) return <div className="container section">…</div>
  if (!session) return <Login />
  if (isAdmin === null) return <div className="container section">…</div>
  if (!isAdmin)
    return (
      <div className="container section center">
        <p>Ce compte ({session.user.email}) n’a pas accès à l’administration.</p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Se déconnecter</button>
      </div>
    )

  return (
    <div className="admin container section" dir="ltr">
      <div className="admin__head">
        <h1 className="page-title">Administration</h1>
        <div className="admin__user">
          <span className="muted small">{session.user.email}</span>
          <button className="btn btn--sm" onClick={() => supabase.auth.signOut()}>Déconnexion</button>
        </div>
      </div>
      <div className="tabs">
        <button className={tab === 'orders' ? 'on' : ''} onClick={() => setTab('orders')}>Commandes</button>
        <button className={tab === 'products' ? 'on' : ''} onClick={() => setTab('products')}>Produits</button>
        <button className={tab === 'shipping' ? 'on' : ''} onClick={() => setTab('shipping')}>Livraison</button>
      </div>
      {tab === 'orders' && <AdminOrders />}
      {tab === 'products' && <AdminProducts />}
      {tab === 'shipping' && <AdminShipping />}
    </div>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const redirect = window.location.origin + window.location.pathname + '#/admin'
    const res =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
    setBusy(false)
    if (res.error) return setMsg(res.error.message)
    if (mode === 'signup' && !res.data.session) setMsg('Compte créé. Vérifiez votre e-mail pour le confirmer, puis connectez-vous.')
  }

  return (
    <div className="container section" dir="ltr">
      <form className="login card-box" onSubmit={submit}>
        <img src={`${import.meta.env.BASE_URL}logo-256.webp`} alt="" width="96" height="96" />
        <h1>{mode === 'login' ? 'Connexion admin' : 'Créer le compte admin'}</h1>
        <label className="field"><span>E-mail</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label className="field"><span>Mot de passe</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        {msg && <p className="alert">{msg}</p>}
        <button className="btn btn--gold btn--block" disabled={busy}>{busy ? '…' : mode === 'login' ? 'Se connecter' : 'Créer le compte'}</button>
        <button type="button" className="link-muted" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? 'Première fois ? Créer le compte admin' : 'J’ai déjà un compte'}
        </button>
      </form>
    </div>
  )
}
