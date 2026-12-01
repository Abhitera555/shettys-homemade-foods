import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { adminApi } from '@/lib/auth';
import { env } from '@/lib/env';
import { fail } from '@/lib/http';

export const dynamic = 'force-dynamic';
const MAX = 100 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime'];

/**
 * Lets the admin browser upload a photo or video straight to Vercel Blob (up to 100 MB).
 * Step 1 (signed-in admins only): issue a short-lived upload token. Step 2: Vercel tells us the upload finished.
 */
export async function POST(req: Request) {
  if (!env.blobToken) return fail('File storage isn’t connected yet. Connect a Vercel Blob store to this project.', 503);
  const body = (await req.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) return fail('Bad request.', 400);
  if (body.type === 'blob.generate-client-token') {
    const a = await adminApi(); if (a instanceof Response) return a;
  }
  try {
    const res = await handleUpload({
      body, request: req, token: env.blobToken,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^[a-z0-9-]{1,30}\/\d{4}-\d{2}\/[a-z0-9-]+\.[a-z0-9]{2,5}$/i.test(pathname)) throw new Error('Bad file name.');
        return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX, addRandomSuffix: true, cacheControlMaxAge: 31536000 };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(res);
  } catch (e: any) {
    return fail(e?.message || 'Couldn’t prepare the upload.', 400);
  }
}
