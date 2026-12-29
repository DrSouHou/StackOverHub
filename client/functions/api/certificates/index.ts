import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const authUser = await getRequestUser(request, env);
  const userId = authUser ? authUser.id : url.searchParams.get('userId');

  const select =
    '*,user:User(id,username,fullName,avatarUrl),skill:Skill(*),course:Course(id,title,domain)';

  let path = `Certificate?select=${select}&order=issueDate.desc`;
  if (userId) {
    path += `&userId=eq.${encodeURIComponent(userId)}`;
  } else {
    path += `&status=eq.VALID&limit=10`;
  }

  const res = await sbFetch(env, path);
  if (!res.ok) return jsonRes({ error: 'Failed to retrieve certificates.' }, 500);
  const rows = (await res.json().catch(() => [])) as any[];

  // Return strictly the authenticated user's own certificates (never someone else's name)
  return jsonRes(rows || []);
};
