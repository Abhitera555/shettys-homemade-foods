import { adminApi } from '@/lib/auth';
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { ok, fail, body, handle } from '@/lib/http';
import { randomUUID } from 'crypto';

export const dynamic = 'force-dynamic';
const MAX = 100 * 1024 * 1024;
/** Gives the browser a one-time link to upload a photo or video straight to storage. */
export const POST = handle(async (req) => {
  const a = await adminApi(); if (a instanceof Response) return a;
  const b = await body(req);
  const type = String(b.type || ''), size = Number(b.size || 0);
  if (!/^(image\/(jpeg|png|webp|gif|avif)|video\/(mp4|webm|quicktime))$/.test(type)) return fail('Use a JPG, PNG or WebP photo, or an MP4, MOV or WebM video.', 415);
  if (size > MAX) return fail(`That file is ${Math.round(size / 1048576)} MB. The limit is 100 MB.`, 413);
  const folder = String(b.folder || 'misc').replace(/[^a-z0-9-]/gi, '').slice(0, 30) || 'misc';
  const ext = (String(b.name || '').match(/\.([a-z0-9]{2,5})$/i)?.[1] || type.split('/')[1]).toLowerCase().replace('quicktime', 'mov').replace('jpeg', 'jpg');
  const d = new Date();
  const path = `${folder}/${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}/${randomUUID()}.${ext}`;
  const { data, error } = await db().storage.from('media').createSignedUploadUrl(path);
  if (error || !data) return fail(error?.message || 'Couldn’t prepare the upload.', 500);
  return ok({ uploadUrl: data.signedUrl, path, publicUrl: `${env.supabaseUrl}/storage/v1/object/public/media/${path}` });
});
