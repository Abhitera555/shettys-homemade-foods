import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { dbConfigured } from '@/lib/env';
import { SetupForm } from '@/components/admin/AuthForms';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'First-time setup' };
export default async function Setup() {
  if (!dbConfigured()) redirect('/admin/login');
  const { count } = await db().from('admin_users').select('user_id', { count: 'exact', head: true });
  if (count) redirect('/admin/login');
  return (
    <div className="adm adm-auth"><div className="box">
      <img src="/img/logo.webp" alt="" width={72} height={72} />
      <h1>Create the owner account</h1>
      <p className="muted">This page works once. After the first admin is created it’s switched off.</p>
      <SetupForm />
    </div></div>
  );
}
