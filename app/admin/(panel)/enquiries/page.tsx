'use client';
import { Resource } from '@/components/admin/Resource';
const ST: [string, string][] = [['new', 'New'], ['replied', 'Replied'], ['closed', 'Closed']];
export default function Enquiries() {
  return <Resource c={{
    table: 'enquiries', title: 'Enquiries', singular: 'enquiry', noCreate: true, exportKind: 'enquiries',
    sub: 'Messages from the Contact page. Reply on WhatsApp or by phone, then mark them replied.',
    filters: [{ k: 'status', label: 'Status', options: ST }],
    empty: 'No messages yet.',
    cols: [
      { label: 'From', render: (r) => <span><span className="nm">{r.name}</span><span className="sub">{new Date(r.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></span> },
      { label: 'Message', render: (r) => <span style={{ display: 'block', maxWidth: 460 }}>{r.subject && <b>{r.subject}: </b>}{r.message}</span> },
      { label: 'Contact', render: (r) => <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><a className="b g s" href={`https://wa.me/91${r.phone}`} target="_blank" rel="noopener">WhatsApp</a><a className="b g s" href={`tel:+91${r.phone}`}>Call</a>{r.email && <a className="b g s" href={`mailto:${r.email}`}>Email</a>}</span> },
      { label: 'Status', render: (r) => <span className={'pill ' + (r.status === 'new' ? 'low' : r.status === 'replied' ? 'ok' : '')}>{ST.find((s) => s[0] === r.status)?.[1]}</span> },
    ],
    fields: [{ k: 'status', label: 'Status', type: 'select', options: ST }],
  }} />;
}
