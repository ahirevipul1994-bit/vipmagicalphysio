import { getDatabase } from '@netlify/database';

export const database = () => getDatabase();
export const reply = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

export const kinds = ['GENERAL', 'CLINIC', 'HOME_VISIT', 'ONLINE'] as const;
export const languages = ['en', 'hi', 'mr'] as const;

export function sameOriginJson(request: Request) {
  const origin = request.headers.get('origin');
  return origin === new URL(request.url).origin &&
    request.headers.get('content-type')?.split(';')[0].trim() === 'application/json';
}

export async function readJson(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode());
      bytes += value.byteLength;
      if (bytes > 24_000) { await reader.cancel(); return null; }
      body += decoder.decode(value, { stream: true });
    }
  } catch { return null; }
}
