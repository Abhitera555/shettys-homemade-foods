/** Splits a SQL script into statements, keeping $$…$$ function bodies and quoted text intact. */
export function splitSql(script: string): string[] {
  const out: string[] = []; let cur = ''; let i = 0;
  let dollar: string | null = null, quote = false, line = false;
  while (i < script.length) {
    const ch = script[i], two = script.slice(i, i + 2);
    if (line) { cur += ch; if (ch === '\n') line = false; i++; continue; }
    if (dollar) { if (script.startsWith(dollar, i)) { cur += dollar; i += dollar.length; dollar = null; } else { cur += ch; i++; } continue; }
    if (quote) { cur += ch; if (ch === "'") quote = false; i++; continue; }
    if (two === '--') { line = true; cur += two; i += 2; continue; }
    if (ch === "'") { quote = true; cur += ch; i++; continue; }
    const m = /^\$[a-zA-Z_]*\$/.exec(script.slice(i, i + 40));
    if (m) { dollar = m[0]; cur += dollar; i += dollar.length; continue; }
    if (ch === ';') { if (cur.replace(/--[^\n]*/g, '').trim()) out.push(cur.trim()); cur = ''; i++; continue; }
    cur += ch; i++;
  }
  if (cur.replace(/--[^\n]*/g, '').trim()) out.push(cur.trim());
  return out;
}
