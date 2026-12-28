import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BODY_FONTS, DEFAULT_HOME, DEFAULT_THEME, HEADING_FONTS, THEME_PRESETS, homeOf, themeOf } from '../lib/defaults'
import { applyTheme, loadFonts, type Mode } from '../lib/theme'
import type { HomeConfig, Perk, Settings, Theme } from '../lib/types'
import { ColorField, Seg, Toggle, Uploader, useToast } from './ui'

export function PerkList({ label, list, onChange }: { label: string; list: Perk[]; onChange: (l: Perk[]) => void }) {
  return (
    <div className="f">
      <span>{label}</span>
      {list.map((p, i) => (
        <div key={i} className="row perk-ed">
          <input className="ic" value={p.icon} onChange={(e) => onChange(list.map((x, k) => (k === i ? { ...x, icon: e.target.value } : x)))} />
          <input className="grow" value={p.text} onChange={(e) => onChange(list.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)))} />
          <button className="x" onClick={() => onChange(list.filter((_, k) => k !== i))}>×</button>
        </div>
      ))}
      <button className="b4" onClick={() => onChange([...list, { icon: '✨', text: '' }])}>+ زيد</button>
    </div>
  )
}

export default function Design() {
  const toast = useToast()
  const [t, setT] = useState<Theme | null>(null)
  const [h, setH] = useState<HomeConfig | null>(null)
  const [s, setS] = useState<Settings | null>(null)
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [pm, setPm] = useState<Mode>('light')
  const prev = useRef<HTMLDivElement>(null)
  useEffect(() => {
    supabase.from('settings').select('*').eq('id', 1).single().then(({ data }) => { setS(data as Settings); setT(themeOf(data as Settings)); setH(homeOf(data as Settings)) })
    loadFonts([...BODY_FONTS, ...HEADING_FONTS])
  }, [])
  useEffect(() => { if (t && prev.current) applyTheme(t, pm, prev.current) }, [t, pm])
  if (!t || !h) return <div className="muted">…</div>
  const st = <K extends keyof Theme>(k: K, v: Theme[K]) => { setT({ ...t, [k]: v }); setDirty(true) }
  const sh = <K extends keyof HomeConfig>(k: K, v: HomeConfig[K]) => { setH({ ...h, [k]: v }); setDirty(true) }
  async function save() {
    setBusy(true)
    const { error } = await supabase.from('settings').update({ theme: t, home: h }).eq('id', 1)
    setBusy(false)
    if (error) return toast(error.message, 'err')
    setDirty(false); toast('تحفظ التصميم ✓ حلّ المتجر باش تشوفو')
  }
  return (
    <>
      <div className="ph">
        <h1>التصميم</h1>
        <div className="row">
          <a className="b4" href={location.pathname + '#/'} target="_blank" rel="noreferrer">شوف المتجر ↗</a>
          <button className="b1" onClick={save} disabled={busy}>{busy ? '…' : dirty ? 'حفظ التغييرات' : 'حفظ'}</button>
        </div>
      </div>
      <div className="editor">
        <div className="col-main">
          <div className="box">
            <h3>ستايلات جاهزة</h3>
            <div className="presets">
              {THEME_PRESETS.map((p) => (
                <button key={p.name} className={t.preset === p.name ? 'on' : ''} onClick={() => { setT({ ...t, ...p.t, preset: p.name }); setDirty(true) }}>
                  <span><i style={{ background: p.t.primary }} /><i style={{ background: p.t.accent }} /><i style={{ background: p.t.bg }} /></span>{p.name}
                </button>
              ))}
            </div>
          </div>
          <div className="box">
            <h3>الألوان</h3>
            <div className="grid2">
              <ColorField label="اللون الرئيسي (الأزرار، العناوين)" value={t.primary} onChange={(v) => st('primary', v || '#111111')} />
              <ColorField label="اللون الثانوي (زر الواجهة، اللمسات)" value={t.accent} onChange={(v) => st('accent', v || '#c9a24a')} />
              <ColorField label="لون الخلفية" value={t.bg} onChange={(v) => st('bg', v || '#ffffff')} />
              <ColorField label="لون الكتابة" value={t.text} onChange={(v) => st('text', v || '#111111')} />
              <ColorField label="خلفية شريط الإعلان" value={t.announce_bg} onChange={(v) => st('announce_bg', v || '#000000')} />
              <ColorField label="كتابة شريط الإعلان" value={t.announce_text} onChange={(v) => st('announce_text', v || '#ffffff')} />
            </div>
          </div>
          <div className="box">
            <h3>🌙 الوضع الليلي</h3>
            <p className="small muted">الزبون يقدر يبدّل بين النهاري والليلي بالزر 🌙 الفوق. هنا تختار واش يبان الأول.</p>
            <Seg value={t.default_mode} onChange={(v) => st('default_mode', v)} options={[['auto', '🖥️ حسب الهاتف'], ['light', '☀️ نهاري'], ['dark', '🌙 ليلي']]} />
            <div className="grid2">
              <ColorField label="خلفية الوضع الليلي" value={t.dark_bg} onChange={(v) => st('dark_bg', v || '#0b0b0c')} />
              <ColorField label="كتابة الوضع الليلي" value={t.dark_text} onChange={(v) => st('dark_text', v || '#f2ede3')} />
            </div>
          </div>
          <div className="box">
            <h3>الخط والشكل</h3>
            <div className="grid2">
              <label className="f"><span>خط الكتابة</span>
                <select value={t.font} style={{ fontFamily: t.font }} onChange={(e) => st('font', e.target.value)}>{BODY_FONTS.map((f) => <option key={f} style={{ fontFamily: f }}>{f}</option>)}</select></label>
              <label className="f"><span>خط اللوغو والعناوين</span>
                <select value={t.heading_font} style={{ fontFamily: t.heading_font }} onChange={(e) => st('heading_font', e.target.value)}>{HEADING_FONTS.map((f) => <option key={f} style={{ fontFamily: f }}>{f}</option>)}</select></label>
            </div>
            <div className="f"><span>الزوايا</span><Seg value={t.radius} onChange={(v) => st('radius', v)} options={[['sharp', '▢ حادّة'], ['soft', '▢ ناعمة'], ['round', '◯ مدوّرة']]} /></div>
            <div className="f"><span>شكل الأزرار</span><Seg value={t.button_style} onChange={(v) => st('button_style', v)} options={[['filled', 'معبّي'], ['outline', 'إطار برك']]} /></div>
            <div className="f"><span>شكل صور المنتجات</span><Seg value={t.card_ratio} onChange={(v) => st('card_ratio', v)} options={[['3/4', 'طويلة 3:4'], ['4/5', 'وسط 4:5'], ['1/1', 'مربعة 1:1']]} /></div>
            <button className="b4" onClick={() => { setT(DEFAULT_THEME); setDirty(true) }}>رجّع التصميم الأصلي</button>
          </div>
          <div className="box">
            <h3>الواجهة (أول حاجة تبان)</h3>
            <div className="grid2">
              <label className="f"><span>الكتابة الصغيرة فوق</span><input value={h.hero_kicker} placeholder="MODE MASCULINE" onChange={(e) => sh('hero_kicker', e.target.value)} /></label>
              <label className="f"><span>العنوان الكبير</span><input value={h.hero_title} onChange={(e) => sh('hero_title', e.target.value)} /></label>
            </div>
            <label className="f"><span>جملة تحت العنوان (اختياري)</span><input value={h.hero_subtitle} onChange={(e) => sh('hero_subtitle', e.target.value)} /></label>
            <label className="f"><span>كتابة الزر</span><input value={h.hero_button} onChange={(e) => sh('hero_button', e.target.value)} /></label>
            <div className="f"><span>صورة الخلفية (اختياري — بلا صورة يبان اللوغو)</span>
              {h.hero_image ? (
                <div className="hero-ed">
                  <img src={h.hero_image} alt="" />
                  <button className="b4" onClick={() => sh('hero_image', null)}>مسح الصورة</button>
                  <label className="f"><span>تغميق الصورة باش تبان الكتابة: {h.hero_overlay}%</span>
                    <input type="range" min={0} max={80} value={h.hero_overlay} onChange={(e) => sh('hero_overlay', Number(e.target.value))} /></label>
                </div>
              ) : <Uploader multiple={false} folder="brand" title="اختار صورة للواجهة (عرضية أحسن)" onUploaded={([u]) => sh('hero_image', u)} />}
            </div>
            <PerkList label="المميزات اللي تبان في الواجهة" list={h.perks} onChange={(l) => sh('perks', l)} />
          </div>
          <div className="box">
            <h3>أقسام الصفحة الرئيسية</h3>
            <Toggle checked={h.show_categories} onChange={(v) => sh('show_categories', v)} label="بيّن التصنيفات" />
            <Toggle checked={h.show_featured} onChange={(v) => sh('show_featured', v)} label="بيّن المنتجات المميزة" />
            <div className="grid2">
              <label className="f"><span>عنوان المنتجات المميزة</span><input value={h.featured_title} onChange={(e) => sh('featured_title', e.target.value)} /></label>
              <label className="f"><span>عنوان كل المنتجات</span><input value={h.all_title} onChange={(e) => sh('all_title', e.target.value)} /></label>
            </div>
            <Toggle checked={h.show_trust} onChange={(v) => sh('show_trust', v)} label="بيّن شريط الثقة (تحت المنتجات)" />
            {h.show_trust && <PerkList label="شريط الثقة" list={h.trust} onChange={(l) => sh('trust', l)} />}
            <button className="b4" onClick={() => { setH(DEFAULT_HOME); setDirty(true) }}>رجّع الأصل</button>
          </div>
        </div>
        <div className="col-side">
          <div className="box sticky">
            <h3>معاينة <Seg value={pm} onChange={setPm} options={[['light', '☀️'], ['dark', '🌙']]} /></h3>
            <div className="mini shop" ref={prev}>
              <div className="announce">{s?.announcement || 'التوصيل لـ58 ولاية'}</div>
              <div className="mini-hdr">{s?.logo_url ? <img src={s.logo_url} alt="" /> : <b style={{ fontFamily: 'var(--heading-font)' }}>{s?.store_name}</b>}</div>
              <div className={'mini-hero' + (h.hero_image ? ' img' : '')} style={h.hero_image ? { backgroundImage: `url(${h.hero_image})` } : undefined}>
                {h.hero_image && <i style={{ opacity: h.hero_overlay / 100 }} />}
                <small>{h.hero_kicker}</small>
                <strong>{h.hero_title}</strong>
                <span className="btn accent">{h.hero_button}</span>
              </div>
              <div className="mini-grid">
                {[0, 1].map((k) => <div key={k} className="card"><div className="card-img" /><div className="card-body"><h3>بولو بريميوم</h3><div className="card-price"><b>2 900 دج</b></div></div></div>)}
              </div>
              <div className="mini-opts"><span className="chip on">M</span><span className="chip">L</span><span className="sw"><i style={{ background: '#111' }} /></span><span className="sw"><i style={{ background: '#e3d2b4' }} /></span></div>
              <div className="mini-btn"><span className="btn primary block">أكّد الطلب</span></div>
            </div>
            <p className="small muted">المعاينة تقريبية. احفظ وحلّ المتجر باش تشوف النتيجة الحقيقية.</p>
          </div>
        </div>
      </div>
    </>
  )
}
