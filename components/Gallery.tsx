'use client';
import { useEffect, useRef, useState } from 'react';

export type GItem = { id: string; type: 'photo' | 'video'; url: string; poster?: string | null; caption?: string | null; title?: string | null; alt?: string | null };

export function ytId(u: string) {
  const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return m ? m[1] : null;
}
const thumb = (g: GItem) => (g.type === 'photo' ? g.url : ytId(g.url) ? `https://i.ytimg.com/vi/${ytId(g.url)}/hqdefault.jpg` : g.poster || '');

/** Grid pattern of 6: one large tile, two small, three wide (desktop). Phones pair small tiles. */
export function Gallery({ items }: { items: GItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [reduce, setReduce] = useState(false);
  useEffect(() => { setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  let half = 0;
  const cls = items.map((_, i) => {
    const k = i % 6; const big = k === 0, mfull = big || k === 5;
    if (!mfull) half++;
    return { c: big ? 'g-big' : k >= 3 ? 'g-w' : '', mw: k === 5, half: !mfull };
  });
  if (half % 2) { for (let i = cls.length - 1; i >= 0; i--) if (cls[i].half) { cls[i].mw = true; break; } }
  return (
    <>
      <div className="gal" id="gal">
        {items.map((g, i) => {
          const vid = g.type === 'video', yt = vid && ytId(g.url);
          return (
            <button key={g.id} type="button" className={`t ${cls[i].c}${cls[i].mw ? ' g-mw' : ''}${vid ? ' vid' : ''}`} onClick={() => setOpen(i)}
              aria-label={(vid ? 'Play video: ' : 'View photo: ') + (g.caption || g.alt || g.title || '')}>
              {!vid || yt ? <img src={thumb(g)} alt={g.alt || g.caption || ''} loading="lazy" />
                : <video muted loop playsInline autoPlay={!reduce} preload="metadata" poster={g.poster || undefined} src={g.url} aria-hidden="true" />}
              {vid && <i className="play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg></i>}
              {g.caption && <span>{g.caption}</span>}
            </button>
          );
        })}
      </div>
      {open !== null && <Viewer items={items} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Viewer({ items, start, onClose }: { items: GItem[]; start: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [cur, setCur] = useState(start);
  const n = items.length, g = items[cur], vid = g.type === 'video', yt = vid && ytId(g.url);
  useEffect(() => {
    const d = ref.current!; if (!d.open) d.showModal();
    document.querySelectorAll<HTMLVideoElement>('#gal video').forEach((v) => v.pause());
    return () => { document.querySelectorAll<HTMLVideoElement>('#gal video').forEach((v) => v.play().catch(() => {})); };
  }, []);
  const go = (d: number) => setCur((cur + d + n) % n);
  return (
    <dialog ref={ref} className="glb" aria-label="Gallery" onClose={onClose}
      onClick={(e) => { const t = e.target as HTMLElement; if (t === ref.current || t.classList.contains('in')) ref.current?.close(); }}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }}>
      <div className="in"><figure>
        {!vid ? <img src={g.url} alt={g.alt || g.caption || ''} />
          : yt ? <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1`} title={g.caption || 'Video'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          : <video key={g.id} controls autoPlay playsInline poster={g.poster || undefined} src={g.url} />}
        {(g.caption || g.title) && <figcaption>{g.title || g.caption} <small>{cur + 1} of {n}</small></figcaption>}
      </figure></div>
      <button type="button" className="x" aria-label="Close" autoFocus onClick={() => ref.current?.close()}>×</button>
      {n > 1 && <><button type="button" className="nv prev" aria-label="Previous" onClick={() => go(-1)}>‹</button><button type="button" className="nv next" aria-label="Next" onClick={() => go(1)}>›</button></>}
    </dialog>
  );
}
