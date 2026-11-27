'use client';
import { Resource } from '@/components/admin/Resource';
export default function Subscribers() {
  return <Resource c={{
    table: 'newsletter_subscribers', title: 'Newsletter subscribers', singular: 'subscriber', noCreate: true, exportKind: 'subscribers', per: 100,
    sub: 'People who signed up on the home page. Export the list to send emails from your email tool.',
    empty: 'No subscribers yet.',
    cols: [{ label: 'Email', k: 'email' }, { label: 'Signed up', render: (r) => new Date(r.created_at).toLocaleDateString('en-IN') }],
    fields: [],
  }} />;
}
