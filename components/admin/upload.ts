'use client';
import { upload } from '@vercel/blob/client';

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

const OK = /^(image\/(jpeg|png|webp|gif|avif)|video\/(mp4|webm|quicktime))$/;
const MAX = 100 * 1024 * 1024;

export async function uploadFile(file: File | Blob, folder: string, name = 'file'): Promise<{ url?: string; error?: string }> {
  const body = file instanceof File ? await shrink(file) : file;
  const type = body.type || (file as File).type;
  if (!OK.test(type)) return { error: 'Use a JPG, PNG or WebP photo, or an MP4, MOV or WebM video.' };
  if (body.size > MAX) return { error: `That file is ${Math.round(body.size / 1048576)} MB. The limit is 100 MB.` };
  const ext = (type === 'image/webp' ? 'webp' : (String((file as File).name || name).match(/\.([a-z0-9]{2,5})$/i)?.[1] || type.split('/')[1]))
    .toLowerCase().replace('quicktime', 'mov').replace('jpeg', 'jpg');
  const f = String(folder || 'misc').replace(/[^a-z0-9-]/gi, '').slice(0, 30) || 'misc';
  const d = new Date();
  const path = `${f}/${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${ext}`;
  try {
    const r = await upload(path, body, { access: 'public', handleUploadUrl: '/api/admin/upload', contentType: type, multipart: body.size > 8 * 1024 * 1024 });
    return { url: r.url };
  } catch (e: any) {
    return { error: /sign in/i.test(e?.message || '') ? 'Please sign in again.' : e?.message?.includes('storage') ? e.message : 'Upload failed. Check your connection and try again.' };
  }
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
