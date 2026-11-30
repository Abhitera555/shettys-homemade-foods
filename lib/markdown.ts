/** Tiny, safe Markdown for CMS pages: headings (##), **bold**, *italic*, [links](url), lists and paragraphs. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function inline(s: string) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|mailto:|tel:)[^)\s]+)\)/g, '<a href="$2">$1</a>');
}
export function markdown(src: string): string {
  const out: string[] = [];
  const blocks = String(src || '').replace(/\r/g, '').split(/\n{2,}/);
  for (const b of blocks) {
    let lines = b.split('\n').filter((l) => l.trim() !== '');
    while (lines.length) {
      const h = lines[0].match(/^\s*(#{1,3})\s+(.*)$/);
      if (h) { const n = Math.max(2, Math.min(4, h[1].length)); out.push(`<h${n}>${inline(h[2])}</h${n}>`); lines = lines.slice(1); continue; }
      if (/^\s*[-*]\s+/.test(lines[0])) {
        const items: string[] = []; while (lines.length && /^\s*[-*]\s+/.test(lines[0])) items.push(lines.shift()!.replace(/^\s*[-*]\s+/, ''));
        out.push('<ul>' + items.map((i) => `<li>${inline(i)}</li>`).join('') + '</ul>'); continue;
      }
      if (/^\s*\d+[.)]\s+/.test(lines[0])) {
        const items: string[] = []; while (lines.length && /^\s*\d+[.)]\s+/.test(lines[0])) items.push(lines.shift()!.replace(/^\s*\d+[.)]\s+/, ''));
        out.push('<ol>' + items.map((i) => `<li>${inline(i)}</li>`).join('') + '</ol>'); continue;
      }
      const para: string[] = []; while (lines.length && !/^\s*(#{1,3}\s|[-*]\s|\d+[.)]\s)/.test(lines[0])) para.push(lines.shift()!);
      out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    }
  }
  return out.join('\n');
}
