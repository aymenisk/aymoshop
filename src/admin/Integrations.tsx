import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Toggle, useToast } from './ui'

interface Integ { id: number; sheets_enabled: boolean; sheets_url: string | null; sheets_doc_url: string | null; sheets_secret: string; sheets_sync_status: boolean }
interface Log { created_at: string; order_id: number | null; event: string; status_code: number | null; reply: string | null; error: string | null }

const script = (secret: string, sheet: string) => `// Aymo Shop → Google Sheets
const SECRET = '${secret}';
// The Google Sheet the orders go into (empty = the sheet this script was opened from)
const SHEET_URL = '${sheet}';
const HEADERS = ['رقم الطلب','التاريخ','الحالة','الاسم','الهاتف','الولاية','البلدية','العنوان','التوصيل','المنتجات','SKU','الكمية','سعر المنتجات','سعر التوصيل','المجموع','ملاحظة الزبون','خانات إضافية','ملاحظة داخلية','المصدر'];
const STATUS = {new:'جديد',confirmed:'مؤكد',no_answer:'ما ردّش',shipped:'عند التوصيل',delivered:'مسلّم',returned:'راجع',cancelled:'ملغى'};
// Header names this script understands (Arabic, French or English). Unknown columns are left as you typed them.
const FIELDS = {
  'رقم الطلب':'id','id':'id','order id':'id','order':'id','commande':'id',
  'التاريخ':'created_at','date':'created_at',
  'الحالة':'status','status':'status','statut':'status',
  'الاسم':'name','full name':'name','name':'name','nom':'name',
  'الهاتف':'phone','phone number':'phone','phone':'phone','téléphone':'phone','telephone':'phone',
  'الولاية':'wilaya','state':'wilaya','wilaya':'wilaya',
  'البلدية':'commune','city':'commune','commune':'commune',
  'العنوان':'address','address':'address','adresse':'address',
  'التوصيل':'delivery','delivery':'delivery','delivery type':'delivery','livraison':'delivery',
  'المنتجات':'products','products':'products','produits':'products','title':'title','product':'title','product name':'title','produit':'title',
  'variants':'variants','variant':'variants','المتغيرات':'variants',
  'sku':'sku',
  'الكمية':'qty','quantity':'qty','qty':'qty','quantité':'qty',
  'سعر المنتجات':'subtotal','price':'subtotal','subtotal':'subtotal','prix':'subtotal',
  'سعر التوصيل':'shipping','shipping cost':'shipping','shipping':'shipping','frais de livraison':'shipping',
  'المجموع':'total','total price':'total','total':'total',
  'ملاحظة الزبون':'note','note':'note',
  'خانات إضافية':'extra','extra':'extra',
  'ملاحظة داخلية':'admin_note','admin note':'admin_note',
  'المصدر':'source','source':'source'
};

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.secret !== SECRET) return ContentService.createTextOutput('forbidden');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SHEET_URL ? SpreadsheetApp.openByUrl(SHEET_URL) : SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheets()[0];
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS);
      sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#0a0a0a').setFontColor('#e9c874');
      sh.setFrozenRows(1);
      sh.setRightToLeft(true);
    }
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
    const key = h => FIELDS[h.toLowerCase()] || FIELDS[h];
    const base = { ...d, status: STATUS[d.status] || d.status, phone: "'" + d.phone };
    // one row per product line (same order number on each row)
    const lines = (d.lines && d.lines.length ? d.lines : [{}]).map(l => ({ ...base, ...l }));
    const rows = lines.map(v => head.map(h => { const k = key(h); return k && v[k] != null ? v[k] : ''; }));
    const idCol = head.findIndex(h => key(h) === 'id');
    const n = sh.getLastRow() - 1;
    const found = [];
    if (idCol >= 0 && n > 0) sh.getRange(2, idCol + 1, n, 1).getValues().forEach((r, j) => { if (String(r[0]) === String(d.id)) found.push(j + 2); });
    const lineNums = [];
    rows.forEach((row, j) => {
      if (j < found.length) {
        // keep what you typed yourself in columns the store does not fill
        const old = sh.getRange(found[j], 1, 1, head.length).getValues()[0];
        sh.getRange(found[j], 1, 1, head.length).setValues([row.map((v, c) => key(head[c]) ? v : old[c])]);
        lineNums.push(found[j]);
      } else if (found.length) {
        const after = lineNums[lineNums.length - 1];
        sh.insertRowAfter(after);
        sh.getRange(after + 1, 1, 1, head.length).setValues([row]);
        lineNums.push(after + 1);
      } else {
        sh.appendRow(row);
        lineNums.push(sh.getLastRow());
      }
    });
    return ContentService.createTextOutput('ok | ' + ss.getName() + ' | ' + sh.getName() + ' | row ' + lineNums.join(','));
  } finally {
    lock.releaseLock();
  }
}
`

const SCRIPT_RE = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/
const docUrl = (u: string | null) => { const m = (u || '').trim().match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]+/); return m ? m[0] + '/edit' : null }

export default function Integrations() {
  const toast = useToast()
  const [s, setS] = useState<Integ | null>(null)
  const [log, setLog] = useState<Log[]>([])
  const [busy, setBusy] = useState(false)
  const loadLog = () => supabase.rpc('integration_recent').then(({ data }) => setLog((data as Log[]) || []))
  useEffect(() => { supabase.from('integrations').select('*').eq('id', 1).single().then(({ data }) => setS(data as Integ)); loadLog() }, [])
  if (!s) return <div className="muted">…</div>
  const okUrl = SCRIPT_RE.test((s.sheets_url || '').trim())
  const doc = docUrl(s.sheets_doc_url) || ''

  async function save(v = s!) {
    if ((v.sheets_doc_url || '').trim() && !docUrl(v.sheets_doc_url)) { toast('رابط الشيت لازم يبدا بـ https://docs.google.com/spreadsheets/d/', 'err'); return false }
    if (v.sheets_enabled && !SCRIPT_RE.test((v.sheets_url || '').trim())) { toast('الرابط لازم يبدا بـ https://script.google.com/macros/s/ ويكمل بـ /exec', 'err'); return false }
    setBusy(true)
    const { error } = await supabase.from('integrations').update({ sheets_enabled: v.sheets_enabled, sheets_url: (v.sheets_url || '').trim() || null, sheets_doc_url: docUrl(v.sheets_doc_url), sheets_sync_status: v.sheets_sync_status }).eq('id', 1)
    setBusy(false)
    if (error) { toast(error.message, 'err'); return false }
    toast('تحفظ ✓'); return true
  }
  async function test() {
    if (!(await save())) return
    const { error } = await supabase.rpc('sheets_test')
    if (error) return toast(error.message, 'err')
    toast('تبعث سطر تجربة… شوف الـ Sheet تاعك'); setTimeout(loadLog, 4000)
  }
  return (
    <>
      <div className="ph"><h1>الربط</h1></div>
      <div className="box">
        <h3>🟩 Google Sheets</h3>
        <p>كل طلبية جديدة تتزاد وحدها كسطر في الـ Sheet، وكي تبدّل الحالة هنا تتبدّل تمّاك تاني.</p>
        <ol>
          <li>افتح <a href="https://sheets.new" target="_blank" rel="noreferrer">sheets.new</a> (يتحلّك Google Sheet جديد) وسمّيه "طلبيات Aymo Shop".</li>
          <li>من الفوق: <b>Extensions ← Apps Script</b> (بالعربية: <b>الإضافات ← Apps Script</b>).</li>
          <li>انسخ رابط الشيت من فوق في المتصفح (يبدا بـ <code>https://docs.google.com/spreadsheets/d/</code>) والصقو هنا، واضغط <b>حفظ</b>:</li>
        </ol>
        <label className="f"><span>رابط الشيت (Google Sheet) اللي تدخل فيه الطلبيات</span>
          <input dir="ltr" placeholder="https://docs.google.com/spreadsheets/d/…/edit" value={s.sheets_doc_url || ''} onChange={(e) => setS({ ...s, sheets_doc_url: e.target.value })} />
          {s.sheets_doc_url && !docUrl(s.sheets_doc_url) && <small className="bad">الرابط لازم يبدا بـ https://docs.google.com/spreadsheets/d/</small>}
        </label>
        <ol start={4}><li>امسح كلش اللي كاين في Apps Script، والصق هذا الكود 👇 (اضغط "نسخ الكود"). الكود فيه رابط الشيت، يكتب فيه هو مهما كان.</li></ol>
        <div className="code">
          <button className="b3" onClick={() => { navigator.clipboard.writeText(script(s.sheets_secret, doc)); toast('تنسخ الكود ✓') }}>📋 نسخ الكود</button>
          <pre dir="ltr">{script(s.sheets_secret, doc)}</pre>
        </div>
        <ol start={5}>
          <li>اضغط 💾 <b>Save</b>، من بعد <b>Deploy ← New deployment</b>.</li>
          <li>اضغط ⚙️ حدا "Select type" واختار <b>Web app</b>.</li>
          <li><b>Execute as:</b> Me · <b>Who has access:</b> <b>Anyone</b> ← <b>Deploy</b>.</li>
          <li>Google يطلب الإذن: <b>Authorize access</b> ← اختار حسابك ← <b>Advanced</b> ← <b>Go to … (unsafe)</b> ← <b>Allow</b>. (عادي، هذا السكريبت تاعك انت.)</li>
          <li>انسخ الرابط <b>Web app URL</b> (يكمل بـ <code>/exec</code>) والصقو هنا 👇</li>
        </ol>
        <label className="f"><span>Web app URL</span>
          <input dir="ltr" placeholder="https://script.google.com/macros/s/…/exec" value={s.sheets_url || ''} onChange={(e) => setS({ ...s, sheets_url: e.target.value })} />
          {s.sheets_url && !okUrl && <small className="bad">الرابط ماشي صحيح: لازم يبدا بـ https://script.google.com/macros/s/ ويكمل بـ /exec</small>}
        </label>
        <Toggle checked={s.sheets_enabled} onChange={(v) => setS({ ...s, sheets_enabled: v })} label="مفعّل: ابعث الطلبيات للـ Sheet" />
        <Toggle checked={s.sheets_sync_status} onChange={(v) => setS({ ...s, sheets_sync_status: v })} label="كي نبدّل الحالة ولا المعلومات هنا، بدّلها في الـ Sheet تاني" />
        <div className="row">
          <button className="b1" onClick={() => save()} disabled={busy}>حفظ</button>
          <button className="b3" onClick={test} disabled={busy || !okUrl}>🧪 ابعث سطر تجربة</button>
        </div>
        <p className="small muted">⚠️ ما تعطيش رابط الـ Web app لحتى واحد. إذا بدّلت الكود في Apps Script، لازم <b>Deploy ← Manage deployments ← ✏️ ← Version: New version</b> باش الرابط يبقى نفسو.</p>
      </div>
      <div className="box">
        <h3>آخر الإرسالات <button className="b4" onClick={loadLog}>↻ تحديث</button></h3>
        {log.length ? (
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>الوقت</th><th>الطلب</th><th>النوع</th><th>النتيجة</th></tr></thead>
            <tbody>
              {log.map((l, i) => {
                const ok = l.status_code != null && l.status_code < 400 && /^ok/.test(l.reply || 'ok')
                return (
                  <tr key={i}>
                    <td className="small">{new Date(l.created_at).toLocaleString('fr-DZ')}</td>
                    <td>{l.order_id ? `#${l.order_id}` : 'تجربة'}</td>
                    <td>{l.event === 'new' ? 'طلب جديد' : l.event === 'update' ? 'تحديث' : 'تجربة'}</td>
                    <td>{l.status_code == null && !l.error ? <span className="muted">⏳ راهو يتبعث</span> : ok
                      ? <span className="good">✓ وصل {l.reply && l.reply.length > 2 && <small dir="ltr">{l.reply.replace(/^ok \| /, '')}</small>}</span>
                      : <span className="bad">✗ {l.error || (l.reply && l.reply !== 'HTML' ? l.reply : l.status_code)}</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>
        ) : <p className="muted">مازال ما تبعث والو.</p>}
      </div>
    </>
  )
}
