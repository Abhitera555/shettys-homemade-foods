'use client';
import { useEffect, useState } from 'react';

/** Hero image; when the admin adds more than one hero banner they cross-fade every 5 seconds. */
export function HeroSlides({ images }: { images: { src: string; alt: string }[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (images.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % images.length), 5000);
    return () => clearInterval(t);
  }, [images.length]);
  return (
    <div className="hero-main">
      {images.map((im, k) => (
        <img key={im.src + k} src={im.src} alt={k === i ? im.alt : ''} aria-hidden={k !== i || undefined} fetchPriority={k === 0 ? 'high' : 'low'}
          style={k === 0 ? { transition: 'opacity .8s', opacity: k === i ? 1 : 0 } : { position: 'absolute', inset: 0, transition: 'opacity .8s', opacity: k === i ? 1 : 0 }} />
      ))}
    </div>
  );
}
