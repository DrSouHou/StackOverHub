import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Unauthorized' }, 401);
  const res = await sbFetch(
    env,
    `User?id=eq.${encodeURIComponent(authUser.id)}&select=id,email,username,fullName,avatarUrl,headline,bio,reputation,role:Role(name)&limit=1`
  );
  const rows = (await res.json()) as any[];
  if (!rows?.length) return jsonRes({ error: 'User not found' }, 404);
  const u = rows[0];
  return jsonRes({
    id: u.id,
    email: u.email,
    username: u.username,
    fullName: u.fullName,
    role: u.role?.name || 'LEARNER',
    avatarUrl: u.avatarUrl || undefined,
    headline: u.headline || undefined,
    bio: u.bio || undefined,
    reputation: u.reputation ?? 0,
  });
};
