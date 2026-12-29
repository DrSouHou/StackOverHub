import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser || String(authUser.role).toUpperCase() !== 'ADMIN') {
    return jsonRes({ error: 'Admin access required.' }, 403);
  }

  const res = await sbFetch(
    env,
    'User?select=id,email,username,fullName,headline,reputation,createdAt,role:Role(id,name)&order=createdAt.desc'
  );
  if (!res.ok) return jsonRes({ error: 'Failed to retrieve users.' }, 500);
  const rows = (await res.json()) as any[];
  return jsonRes(rows || []);
};
