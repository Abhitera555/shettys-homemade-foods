'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, useUI } from '@/components/admin/ui';

const ROLE: Record<string, string> = { super_admin: 'Owner (everything)', product_manager: 'Products, categories, gallery, coupons', order_manager: 'Orders, customers, delivery, enquiries', content_manager: 'Homepage, banners, gallery, pages, testimonials' };

export default function ProfilePage() { return <Suspense><Profile /></Suspense>; }

function Profile() {
  const { toast, confirm } = useUI();
  const sp = useSearchParams();
  const [d, setD] = useState<any>(null);
  const [pw, setPw] = useState(''); const [pwErr, setPwErr] = useState('');
  const [nu, setNu] = useState<any>({ role: 'order_manager' }); const [nuErr, setNuErr] = useState<any>({}); const [nuTop, setNuTop] = useState('');
  const load = () => api('/api/admin/users').then(setD);
  useEffect(() => { load(); }, []);
  if (!d) return <p className="loading">Loading…</p>;
  return (
    <>
      <h1 className="h">Profile & admins</h1><p className="hsub">Signed in as {d.me.email} · {ROLE[d.me.role]}</p>
      {sp.get('reset') && <p className="note">Choose a new password below to finish resetting it.</p>}
      <section className="card"><h2>Change your password</h2>
        <form className="fg c2" noValidate onSubmit={async (e) => { e.preventDefault(); const r = await api('/api/admin/auth/password', 'POST', { password: pw }); if (r.ok) { setPw(''); setPwErr(''); toast('Password changed.'); } else setPwErr(r.error); }}>
          <label className="f"><span>New password</span><small>At least 10 characters.</small><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={pwErr ? true : undefined} />{pwErr && <em>{pwErr}</em>}</label>
          <div className="w"><button className="b p" type="submit">Change password</button></div>
        </form>
      </section>
      {d.me.role === 'super_admin' && (
        <>
          <section className="card"><h2>Admin accounts</h2>
            <table className="tbl"><thead><tr><th>Name</th><th>Can manage</th><th className="r"><span className="sr">Actions</span></th></tr></thead>
              <tbody>{d.users.map((u: any) => <tr key={u.user_id}><td className="first"><span><span className="nm">{u.name || u.email}</span><span className="sub">{u.email}</span></span></td><td data-l="Can manage">{ROLE[u.role]}</td>
                <td className="r">{u.user_id !== d.me.user_id && <button type="button" className="ib del" aria-label={`Remove ${u.email}`} onClick={async () => { if (await confirm({ title: `Remove ${u.email}?`, body: 'They will no longer be able to sign in.', yes: 'Remove', danger: true })) { const r = await api('/api/admin/users?id=' + u.user_id, 'DELETE'); r.ok ? (toast('Removed.'), load()) : toast(r.error); } }}>✕</button>}</td></tr>)}</tbody></table>
          </section>
          <section className="card"><h2>Add an admin</h2><p className="muted" style={{ marginBottom: 10 }}>Share the password with them privately; they can change it after signing in.</p>
            {nuTop && <p className="err">{nuTop}</p>}
            <form className="fg c2" noValidate onSubmit={async (e) => { e.preventDefault(); const r = await api('/api/admin/users', 'POST', nu); if (r.ok) { toast('Admin added.'); setNu({ role: 'order_manager' }); setNuErr({}); setNuTop(''); load(); } else { setNuErr(r.fields || {}); setNuTop(r.error); } }}>
              {[['name', 'Name', 'text'], ['email', 'Email', 'email'], ['password', 'Temporary password', 'text']].map(([k, l, t]) => (
                <label className="f" key={k}><span>{l}</span><input type={t} value={nu[k] || ''} onChange={(e) => setNu({ ...nu, [k]: e.target.value })} aria-invalid={nuErr[k] ? true : undefined} />{nuErr[k] && <em>{nuErr[k]}</em>}</label>
              ))}
              <label className="f"><span>What they can manage</span><select value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}>{Object.entries(ROLE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
              <div className="w"><button className="b p" type="submit">Add admin</button></div>
            </form>
          </section>
        </>
      )}
    </>
  );
}
