'use client';
import { api } from './ui';

/** Shrinks big photos in the browser so pages load fast (longest side 1800 px). */
async function shrink(file: File, max = 1800): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    if (sc === 1 && file.size < 900 * 1024) return file;
    const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res) => c.toBlob((b) => res(b || file), 'image/webp', 0.84));
  } catch { return file; } finally { URL.revokeObjectURL(url); }
}

export async function uploadFile(file: File | Blob, folder: string, name = 'file'): Promise<{ url?: string; error?: string }> {
  const body = file instanceof File ? await shrink(file) : file;
  const type = body.type || (file as File).type;
  const r = await api('/api/admin/upload', 'POST', { name: (file as File).name || name, type, size: body.size, folder });
  if (!r.ok) return { error: r.error };
  const up = await fetch(r.uploadUrl, { method: 'PUT', headers: { 'content-type': type, 'x-upsert': 'false', 'cache-control': 'max-age=31536000' }, body });
  if (!up.ok) return { error: 'Upload failed. Check your connection and try again.' };
  return { url: r.publicUrl };
}

/** Takes a still from a video to use as its cover picture. */
export function videoPoster(file: File): Promise<Blob | null> {
  return new Promise((res) => {
    const v = document.createElement('video'), u = URL.createObjectURL(file); let done = false;
    const fin = (b: Blob | null) => { if (done) return; done = true; URL.revokeObjectURL(u); res(b); };
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onloadeddata = () => { try { v.currentTime = Math.min(1, (v.duration || 2) / 3); } catch { fin(null); } };
    v.onseeked = () => {
      try { const sc = Math.min(1, 1000 / Math.max(v.videoWidth, v.videoHeight)); const c = document.createElement('canvas');
        c.width = Math.round(v.videoWidth * sc) || 800; c.height = Math.round(v.videoHeight * sc) || 450; c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
        c.toBlob((b) => fin(b), 'image/jpeg', 0.8); } catch { fin(null); }
    };
    v.onerror = () => fin(null); setTimeout(() => fin(null), 10000); v.src = u;
  });
}
