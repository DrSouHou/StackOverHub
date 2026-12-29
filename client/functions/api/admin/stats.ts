import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser || String(authUser.role).toUpperCase() !== 'ADMIN') {
    return jsonRes({ error: 'Admin access required.' }, 403);
  }

  const [u, p, pr, c, cert, rep] = await Promise.all([
    sbFetch(env, 'User?select=id'),
    sbFetch(env, 'Post?select=id'),
    sbFetch(env, 'Project?select=id'),
    sbFetch(env, 'Course?select=id'),
    sbFetch(env, 'Certificate?select=id'),
    sbFetch(env, 'Report?status=eq.PENDING&select=id'),
  ]);

  return jsonRes({
    users: ((await u.json().catch(() => [])) as any[]).length,
    posts: ((await p.json().catch(() => [])) as any[]).length,
    projects: ((await pr.json().catch(() => [])) as any[]).length,
    courses: ((await c.json().catch(() => [])) as any[]).length,
    certificates: ((await cert.json().catch(() => [])) as any[]).length,
    pendingReports: ((await rep.json().catch(() => [])) as any[]).length,
  });
};
