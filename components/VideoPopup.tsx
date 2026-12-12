'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

export type PopupCfg = {
  enabled: boolean; video: string; poster: string; title: string; cta_label: string; cta_href: string;
  starts_at: string; ends_at: string; where: string; delay: number;
};

const SKIP = /^\/(cart|checkout|order|track|admin)(\/|$)/;

/** Festival / occasion video popup with "Shop" and close buttons. Shown once per visitor for each video. */
export function VideoPopup({ cfg }: { cfg: PopupCfg }) {
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [ended, setEnded] = useState(false);
  const vid = useRef<HTMLVideoElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const before = useRef<HTMLElement | null>(null);
  const key = 'shf_popup:' + cfg.video;

  useEffect(() => {
    if (!cfg.enabled || !cfg.video || SKIP.test(path)) return;
    const preview = new URLSearchParams(window.location.search).get('popup') === 'preview';
    if (!preview) {
      if (cfg.where !== 'all' && path !== '/') return;
      const now = Date.now();
      if (cfg.starts_at && Date.parse(cfg.starts_at) > now) return;
      if (cfg.ends_at && Date.parse(cfg.ends_at) < now) return;
      try { if (localStorage.getItem(key)) return; } catch { /* private mode: just show it */ }
    }
    const t = setTimeout(() => { before.current = document.activeElement as HTMLElement; setOpen(true); }, Math.max(0, Number(cfg.delay) || 0) * 1000);
    return () => clearTimeout(t);
  }, [cfg, path, key]);

  // Try to play with sound; browsers only allow that after the visitor has interacted with the site.
  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    document.body.style.overflow = 'hidden';
    const v = vid.current;
    if (v && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.muted = false;
      v.play().then(() => setMuted(false)).catch(() => { v.muted = true; setMuted(true); v.play().catch(() => {}); });
    }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function remember() { try { localStorage.setItem(key, String(Date.now())); } catch { /* ignore */ } }
  function close() { vid.current?.pause(); remember(); setOpen(false); before.current?.focus?.(); }
  function sound() {
    const v = vid.current; if (!v) return;
    v.muted = !v.muted; setMuted(v.muted);
    if (v.paused || ended) { v.currentTime = ended ? 0 : v.currentTime; setEnded(false); v.play().catch(() => {}); }
  }

  if (!open) return null;
  const href = cfg.cta_href || '/shop';
  return (
    <div className="vpop" role="dialog" aria-modal="true" aria-label={cfg.title || 'Special offer'} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="vpop-box">
        <div className="vpop-media">
          <video ref={vid} src={cfg.video} poster={cfg.poster || undefined} playsInline preload="auto" muted={muted}
            onEnded={() => setEnded(true)} onClick={sound} />
          <button type="button" className="vpop-x" ref={closeBtn} onClick={close} aria-label="Close">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
          <button type="button" className="vpop-snd" onClick={sound} aria-pressed={!muted}>
            {ended ? 'Play again' : muted ? 'Tap for sound' : 'Sound on'}
          </button>
        </div>
        <div className="vpop-foot">
          {cfg.title && <p>{cfg.title}</p>}
          <a className="btn primary big" href={href} onClick={remember}>{cfg.cta_label || 'Shop now'}</a>
          <button type="button" className="vpop-later" onClick={close}>Not now</button>
        </div>
      </div>
    </div>
  );
}
