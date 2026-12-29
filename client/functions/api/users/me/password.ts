import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../../_lib/supabase';

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const newPassword = String(body.newPassword || '');
  if (newPassword.length < 6) {
    return jsonRes({ error: 'New password must be at least 6 characters.' }, 400);
  }

  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`soh:${authUser.email}:${newPassword}`)
  );
  const passwordHash =
    'sha256:' +
    Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

  const res = await sbFetch(env, `User?id=eq.${encodeURIComponent(authUser.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ passwordHash, updatedAt: new Date().toISOString() }),
  });

  if (!res.ok) return jsonRes({ error: 'Failed to update password.' }, 500);
  return jsonRes({ success: true });
};
