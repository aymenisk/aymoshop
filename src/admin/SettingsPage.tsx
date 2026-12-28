import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Settings } from '../lib/types'
import { Uploader, useToast } from './ui'

export default function SettingsPage() {
  const toast = useToast()
  const [s, setS] = useState<Settings | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { supabase.from('settings').select('*').eq('id', 1).single().then(({ data }) => setS(data as Settings)) }, [])
  if (!s) return <div className="muted">…</div>
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v })
  async function save() {
    setBusy(true)
    const { store_name, tagline, announcement, logo_url, phone, whatsapp, facebook_url, instagram_url, tiktok_url } = s!
    const { error } = await supabase.from('settings').update({ store_name, tagline, announcement, logo_url, phone, whatsapp, facebook_url, instagram_url, tiktok_url, updated_at: new Date().toISOString() }).eq('id', 1)
    setBusy(false)
    error ? toast(error.message, 'err') : toast('تحفظو الإعدادات ✓')
  }
  const f = (k: 'tagline' | 'announcement' | 'phone' | 'whatsapp' | 'facebook_url' | 'instagram_url' | 'tiktok_url', label: string, ltr = false, ph = '') => (
    <label className="f"><span>{label}</span><input dir={ltr ? 'ltr' : undefined} placeholder={ph} value={s[k] ?? ''} onChange={(e) => set(k, e.target.value || null)} /></label>
  )
  return (
    <>
      <div className="ph"><h1>الإعدادات</h1><button className="b1" onClick={save} disabled={busy}>{busy ? '…' : 'حفظ'}</button></div>
      <div className="box">
        <h3>المتجر</h3>
        <label className="f"><span>اسم المتجر</span><input value={s.store_name} onChange={(e) => set('store_name', e.target.value)} /></label>
        {f('tagline', 'الشعار (يبان تحت في الفوتر وفي عنوان الصفحة)')}
        {f('announcement', 'شريط الإعلان (فوق)', false, '🚚 التوصيل لـ58 ولاية')}
        <div className="f">
          <span>اللوغو</span>
          <div className="row">
            {s.logo_url && <img className="logo-prev" src={s.logo_url} alt="" />}
            <Uploader multiple={false} folder="brand" label="رفع اللوغو" onUploaded={([u]) => set('logo_url', u)} />
            {s.logo_url && <button className="b4" onClick={() => set('logo_url', null)}>مسح</button>}
          </div>
          <small className="muted">بلا لوغو، يبان الاسم بالخط تاع البراند.</small>
        </div>
      </div>
      <div className="box">
        <h3>التواصل</h3>
        <div className="grid2">
          {f('phone', 'رقم الهاتف', true, '0555123456')}
          {f('whatsapp', 'واتساب (مثال: 213555123456)', true, '213555123456')}
          {f('facebook_url', 'رابط فيسبوك', true, 'https://facebook.com/…')}
          {f('instagram_url', 'رابط إنستغرام', true, 'https://instagram.com/…')}
          {f('tiktok_url', 'رابط تيك توك', true, 'https://tiktok.com/@…')}
        </div>
      </div>
    </>
  )
}
