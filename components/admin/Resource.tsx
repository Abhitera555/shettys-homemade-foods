'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, useUI } from './ui';
import { uploadFile, videoPoster } from './upload';

export type Field = {
  k: string; label: string;
  type: 'text' | 'textarea' | 'markdown' | 'number' | 'money' | 'bool' | 'select' | 'date' | 'image' | 'media' | 'video' | 'multi' | 'slug';
  hint?: string; wide?: boolean; placeholder?: string;
  options?: [string, string][]; optionsFrom?: { url: string; value: string; label: string };
  show?: (row: any) => boolean;
};
export type Col = { k?: string; label: string; render?: (row: any) => React.ReactNode; r?: boolean };
export type Config = {
  table: string; title: string; sub?: string; singular: string;
  fields: Field[]; cols: Col[];
  sortable?: boolean; noCreate?: boolean; readOnly?: boolean; noDelete?: boolean;
  filters?: { k: string; label: string; options: [string, string][] }[];
  defaults?: any; empty?: string; per?: number; folder?: string;
  exportKind?: string;
  onRow?: (row: any) => void;
};

export function Resource({ c }: { c: Config }) {
  const { toast, confirm } = useUI();
  const [rows, setRows] = useState<any[] | null>(null);
  const [count, setCount] = useState(0);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [flt, setFlt] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<any>(null);
  const [err, setErr] = useState('');
  const per = c.per || 50;

  const load = useCallback(async () => {
    const u = new URLSearchParams({ q, page: String(page), per: String(per), ...flt });
    const r = await api(`/api/admin/r/${c.table}?${u}`);
    if (!r.ok) { setErr(r.error); setRows([]); return; }
    setErr(''); setRows(r.rows); setCount(r.count || 0);
  }, [q, page, JSON.stringify(flt)]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load]);

  async function move(i: number, d: number) {
    if (!rows) return;
    const next = [...rows]; const [x] = next.splice(i, 1); next.splice(i + d, 0, x); setRows(next);
    const r = await api(`/api/admin/r/${c.table}`, 'PATCH', { ids: next.map((y) => y.id) });
    if (!r.ok) { toast(r.error); load(); } else toast('Order saved.');
  }
  async function del(row: any) {
    const name = row.name || row.title || row.code || row.label || row.email || c.singular;
    if (!(await confirm({ title: `Delete ${name}?`, body: 'This can’t be undone.', yes: 'Delete', danger: true }))) return;
    const r = await api(`/api/admin/r/${c.table}?id=${row.id}`, 'DELETE');
    if (r.ok) { toast(`Deleted ${name}.`); load(); } else toast(r.error);
  }

  return (
    <>
      <div className="head">
        <div><h1 className="h">{c.title}</h1>{c.sub && <p className="hsub">{c.sub}</p>}</div>
        <div className="acts">
          {c.exportKind && <a className="b g" href={`/api/admin/export?kind=${c.exportKind}`}>Export CSV</a>}
          {!c.noCreate && !c.readOnly && <button type="button" className="b p" onClick={() => setEdit({ ...(c.defaults || {}) })}>+ Add {c.singular}</button>}
        </div>
      </div>
      <div className="tools">
        <input type="search" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} aria-label={`Search ${c.title}`} />
        {(c.filters || []).map((f) => (
          <select key={f.k} aria-label={f.label} value={flt[f.k] || ''} onChange={(e) => { setFlt({ ...flt, [f.k]: e.target.value }); setPage(0); }}>
            <option value="">{f.label}: all</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
      </div>
      {err && <p className="err">{err}</p>}
      <div className="card" style={{ padding: 8 }}>
        {rows === null ? <p className="loading">Loading…</p> : rows.length === 0 ? <p className="empty">{q ? 'Nothing matches your search.' : c.empty || 'Nothing here yet.'}</p> : (
          <div className="tablewrap"><table className="tbl">
            <thead><tr>{c.cols.map((col) => <th key={col.label} className={col.r ? 'r' : ''}>{col.label}</th>)}<th className="r"><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.id} className={c.readOnly && !c.onRow ? '' : 'click'} onClick={(e) => { if ((e.target as HTMLElement).closest('button,a')) return; if (c.onRow) c.onRow(row); else if (!c.readOnly) setEdit(row); }}>
                  {c.cols.map((col, j) => <td key={col.label} data-l={j ? col.label : undefined} className={(col.r ? 'r ' : '') + (j === 0 ? 'first' : '')}>{col.render ? col.render(row) : String(row[col.k!] ?? '')}</td>)}
                  <td className="r" style={{ whiteSpace: 'nowrap' }}>
                    {c.sortable && !q && <>
                      <button type="button" className="ib" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>{' '}
                      <button type="button" className="ib" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</button>{' '}
                    </>}
                    {!c.readOnly && !c.noDelete && <button type="button" className="ib del" aria-label="Delete" onClick={() => del(row)}>✕</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      {count > per && (
        <div className="pager"><button className="b g s" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span>{page * per + 1}–{Math.min(count, (page + 1) * per)} of {count}</span>
          <button className="b g s" disabled={(page + 1) * per >= count} onClick={() => setPage(page + 1)}>Next</button></div>
      )}
      {edit && <Editor c={c} row={edit} onClose={() => setEdit(null)} onSaved={(name) => { setEdit(null); toast(`Saved ${name}.`); load(); }} />}
    </>
  );
}

function Editor({ c, row, onClose, onSaved }: { c: Config; row: any; onClose: () => void; onSaved: (name: string) => void }) {
  const [d, setD] = useState<any>({ ...row });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [top, setTop] = useState('');
  const [busy, setBusy] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  const set = (k: string, v: any) => setD((x: any) => ({ ...x, [k]: v }));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setTop('');
    const payload: any = { id: d.id };
    c.fields.forEach((f) => { payload[f.k] = d[f.k]; });
    const r = await api(`/api/admin/r/${c.table}`, 'POST', payload);
    setBusy(false);
    if (r.ok) onSaved(r.row.name || r.row.title || r.row.code || r.row.label || c.singular);
    else { setErrs(r.fields || {}); setTop(r.error || 'Couldn’t save.'); }
  }
  return (
    <dialog ref={dlg} className="dlg wide" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <form onSubmit={save} noValidate>
        <h2>{d.id ? `Edit ${c.singular}` : `Add ${c.singular}`}</h2>
        {top && <p className="err" role="alert">{top}</p>}
        <div className="fg c2">
          {c.fields.filter((f) => !f.show || f.show(d)).map((f) => <FieldInput key={f.k} f={f} v={d[f.k]} set={(v) => set(f.k, v)} row={d} setRow={setD} err={errs[f.k]} folder={c.folder || c.table} />)}
        </div>
        <div className="acts" style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
          <button type="button" className="b g" onClick={onClose}>Cancel</button>
          <button type="submit" className="b p" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </dialog>
  );
}

const toLocal = (iso: string) => { if (!iso) return ''; const d = new Date(iso); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

export function FieldInput({ f, v, set, err, folder, row, setRow }: { f: Field; v: any; set: (v: any) => void; err?: string; folder: string; row?: any; setRow?: (fn: any) => void }) {
  const [opts, setOpts] = useState<[string, string][]>(f.options || []);
  const [busy, setBusy] = useState(false);
  const [upErr, setUpErr] = useState('');
  useEffect(() => {
    if (!f.optionsFrom) return;
    api(f.optionsFrom.url).then((r) => { const list = r.rows || r.products || []; setOpts(list.map((x: any) => [x[f.optionsFrom!.value], x[f.optionsFrom!.label]])); });
  }, [f.optionsFrom?.url]); // eslint-disable-line
  const cls = 'f' + (f.wide || ['textarea', 'markdown', 'image', 'media', 'multi'].includes(f.type) ? ' w' : '');
  const inv = err ? true : undefined;
  const label = <><span>{f.label}</span>{f.hint && <small>{f.hint}</small>}</>;
  const errEl = (err || upErr) && <em>{err || upErr}</em>;
  switch (f.type) {
    case 'bool':
      return <label className={'chk' + (f.wide ? ' w' : '')}><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} />{f.label}</label>;
    case 'textarea': case 'markdown':
      return <label className={cls}>{label}<textarea rows={f.type === 'markdown' ? 14 : 4} value={v || ''} placeholder={f.placeholder} onChange={(e) => set(e.target.value)} aria-invalid={inv} />{errEl}</label>;
    case 'select':
      return <label className={cls}>{label}<select value={v ?? ''} onChange={(e) => set(e.target.value || null)} aria-invalid={inv}><option value="">{f.placeholder || 'Choose…'}</option>{opts.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>{errEl}</label>;
    case 'date':
      return <label className={cls}>{label}<input type="datetime-local" value={toLocal(v)} onChange={(e) => set(e.target.value ? new Date(e.target.value).toISOString() : null)} aria-invalid={inv} />{errEl}</label>;
    case 'number': case 'money':
      return <label className={cls}>{label}<input inputMode="decimal" value={v ?? ''} placeholder={f.placeholder} onChange={(e) => set(e.target.value.replace(/[^\d.]/g, ''))} aria-invalid={inv} />{errEl}</label>;
    case 'multi': {
      const arr: string[] = Array.isArray(v) ? v : [];
      return <div className={cls}>{label}<div className="chks">{opts.length ? opts.map(([a, b]) => <label key={a} className="chk"><input type="checkbox" checked={arr.includes(a)} onChange={(e) => set(e.target.checked ? [...arr, a] : arr.filter((x) => x !== a))} />{b}</label>) : <span className="muted">Loading…</span>}</div>{errEl}</div>;
    }
    case 'image': case 'media': case 'video': {
      const isVid = f.type === 'video' || (f.type === 'media' && row?.type === 'video');
      return (
        <div className={cls}>{label}
          <div className="imgf">
            {v && <div className={'pic' + (busy ? ' busy' : '')}>{isVid ? <video src={v} poster={row?.poster || undefined} muted playsInline controls={f.type === 'video'} /> : <img src={v} alt="" />}</div>}
            <label className="b g s" style={{ cursor: 'pointer' }}>
              <input type="file" hidden accept={f.type === 'video' ? 'video/mp4,video/webm' : f.type === 'media' ? 'image/*,video/mp4,video/webm,video/quicktime' : 'image/*'} onChange={async (e) => {
                const file = e.target.files?.[0]; if (!file) return;
                if (f.type === 'video' && !/^video\/(mp4|webm)$/.test(file.type)) { setUpErr('Use an MP4 video so it plays on every phone. iPhone .MOV videos often don’t play on Android or Chrome: share the video to WhatsApp and save it back, or export it as MP4.'); e.target.value = ''; return; }
                setBusy(true); setUpErr('');
                const video = file.type.startsWith('video/');
                const r = await uploadFile(file, folder);
                if (r.error) { setBusy(false); setUpErr(r.error); return; }
                if (f.type === 'media' && setRow) {
                  let poster = null;
                  if (video) { const pb = await videoPoster(file); if (pb) poster = (await uploadFile(new File([pb], 'poster.jpg', { type: 'image/jpeg' }), folder)).url || null; }
                  setRow((x: any) => ({ ...x, [f.k]: r.url, type: video ? 'video' : 'photo', poster }));
                } else set(r.url);
                setBusy(false);
              }} />
              {busy ? 'Uploading…' : v ? 'Replace' : f.type === 'media' ? 'Upload photo or video' : f.type === 'video' ? 'Upload video (MP4)' : 'Upload photo'}
            </label>
            {v && <button type="button" className="b dg s" onClick={() => set(null)}>Remove</button>}
          </div>
          <input style={{ marginTop: 6 }} placeholder={f.type === 'media' ? 'Or paste a link (image, MP4 or YouTube)' : f.type === 'video' ? 'Or paste an MP4 link' : 'Or paste an image link'} value={v || ''} onChange={(e) => {
            const url = e.target.value;
            if (f.type === 'media' && setRow) setRow((x: any) => ({ ...x, [f.k]: url, type: /youtu\.?be|\.mp4|\.webm|\.mov/i.test(url) ? 'video' : x.type || 'photo' }));
            else set(url);
          }} />
          {errEl}
        </div>
      );
    }
    default:
      return <label className={cls}>{label}<input value={v ?? ''} placeholder={f.placeholder} onChange={(e) => set(e.target.value)} aria-invalid={inv} />{errEl}</label>;
  }
}
