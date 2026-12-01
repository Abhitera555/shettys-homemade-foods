'use client';
import { useState } from 'react';
import { api, useUI } from './ui';

export function CacheButton() {
  const { toast } = useUI();
  const [busy, setBusy] = useState(false);
  return (
    <button className="b g" type="button" disabled={busy} onClick={async () => {
      setBusy(true);
      const r = await api('/api/admin/cache', 'POST');
      setBusy(false);
      toast(r.ok ? 'Website refreshed. Visitors now see the latest data.' : r.error || 'Couldn’t refresh the website.');
    }}>{busy ? 'Refreshing…' : 'Refresh website'}</button>
  );
}
