import { createHash } from 'node:crypto';
import { z } from 'zod';

const ownerAddressHash = '3ce66d919a3e913145da6ad6a0414bf1ba6a05df6dff48d0fb43a3448fffe913';
const identityUserEndpoint = 'https://vipmagicalphysio.netlify.app/.netlify/identity/user';
const identityUser = z.object({
  id: z.string().uuid(),
  email: z.email(),
  confirmed_at: z.string().nullish(),
  invited_at: z.string().nullish(),
  app_metadata: z.object({ roles: z.array(z.string()).optional() }).optional(),
});

export async function checkOwner(request: Request): Promise<{ id: string } | 401 | 403> {
  const session = request.headers.get('cookie')?.match(/(?:^|;\s*)nf_jwt=([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)(?:;|$)/)?.[1];
  if (!session) return 401;
  const result = await fetch(identityUserEndpoint, {
    headers: { Authorization: `Bearer ${session}` }, redirect: 'error', signal: AbortSignal.timeout(7000),
  });
  if ([401, 403, 404].includes(result.status)) return 401;
  if (!result.ok) throw new Error('Identity is unavailable');

  const parsed = identityUser.safeParse(await result.json());
  if (!parsed.success) return 403;
  const user = parsed.data;
  const addressHash = createHash('sha256').update(user.email.trim().toLowerCase()).digest('hex');
  if (addressHash !== ownerAddressHash || !user.confirmed_at || (!user.invited_at && !user.app_metadata?.roles?.includes('owner'))) return 403;
  return { id: user.id };
}
