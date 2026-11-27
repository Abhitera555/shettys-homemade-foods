/** Tiny, safe Markdown for CMS pages: headings (##), **bold**, *italic*, [links](url), lists and paragraphs. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function inline(s: string) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|mailto:|tel:)[^)\s]+)\)/g, '<a href="$2">$1</a>');
}
export function markdown(src: string) {
  const blocks = String(src || '').replace(/\r/g, '').split(/\n{2,}/);
  return blocks.map((b) => {
    const t = b.trim();
    if (!t) return '';
    const h = t.match(/^(#{1,3})\s+(.*)$/);
    if (h && !t.includes('\n')) { const n = Math.min(4, h[1].length + 1); return `<h${n}>${inline(h[2])}</h${n}>`; }
    const lines = t.split('\n');
    if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return '<ul>' + lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('') + '</ul>';
    if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) return '<ol>' + lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('') + '</ol>';
    if (h) { const n = Math.min(4, h[1].length + 1); return `<h${n}>${inline(h[2])}</h${n}><p>${lines.slice(1).map(inline).join('<br>')}</p>`; }
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('\n');
}
