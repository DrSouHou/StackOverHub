import { SupabaseEnv, sbFetch, signJwt, getSupabaseConfig, jsonRes } from '../../_lib/supabase';

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const { jwtSecret } = getSupabaseConfig(env);
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body' }, 400);
  }
  const email = String(body.email || '').trim().toLowerCase();
  if (!email) return jsonRes({ error: 'Email is required.' }, 400);

  const res = await sbFetch(
    env,
    `User?email=eq.${encodeURIComponent(email)}&select=id,email,username,fullName,avatarUrl,headline,bio,reputation,role:Role(name)&limit=1`
  );
  const rows = (await res.json()) as any[];
  if (!rows?.length) return jsonRes({ error: 'Invalid credentials.' }, 401);
  const u = rows[0];
  const user = {
    id: u.id,
    email: u.email,
    username: u.username,
    fullName: u.fullName,
    role: u.role?.name || 'LEARNER',
    avatarUrl: u.avatarUrl || undefined,
    headline: u.headline || undefined,
    bio: u.bio || undefined,
    reputation: u.reputation ?? 0,
  };
  const token = await signJwt(
    { id: user.id, email: user.email, role: user.role, username: user.username, fullName: user.fullName },
    jwtSecret
  );
  return jsonRes({ token, user });
};
