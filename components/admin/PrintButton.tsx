'use client';
export function PrintButton() { return <button type="button" onClick={() => window.print()} style={{ height: 40, padding: '0 16px', borderRadius: 20, border: 0, background: '#A84E16', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>Print or save as PDF</button>; }
