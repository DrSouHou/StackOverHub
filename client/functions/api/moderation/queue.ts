import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  const role = String(authUser?.role || '').toUpperCase();
  if (!authUser || (role !== 'MODERATOR' && role !== 'ADMIN')) {
    return jsonRes({ error: 'Moderator or Admin access required.' }, 403);
  }

  const res = await sbFetch(
    env,
    'Report?select=*,reporter:User!Report_reporterId_fkey(id,username,fullName,reputation),resolver:User!Report_resolvedById_fkey(id,username,fullName)&order=createdAt.desc'
  );
  if (!res.ok) return jsonRes({ error: 'Failed to retrieve moderation queue.' }, 500);
  const rows = (await res.json()) as any[];
  return jsonRes(rows || []);
};
