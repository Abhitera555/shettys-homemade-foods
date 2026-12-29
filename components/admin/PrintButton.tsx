'use client';
const DEFAULT = { height: 40, padding: '0 16px', borderRadius: 20, border: 0, background: '#A84E16', color: '#fff', fontWeight: 600, cursor: 'pointer' } as const;
export function PrintButton({ label = 'Print or save as PDF', className }: { label?: string; className?: string }) {
  return <button type="button" className={className} style={className ? undefined : DEFAULT} onClick={() => window.print()}>{label}</button>;
}
