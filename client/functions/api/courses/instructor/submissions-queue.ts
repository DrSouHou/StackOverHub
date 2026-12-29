import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  const role = String(authUser?.role || '').toUpperCase();
  if (!authUser || (role !== 'INSTRUCTOR' && role !== 'ADMIN')) {
    return jsonRes({ error: 'Instructor or Admin access required.' }, 403);
  }

  const res = await sbFetch(
    env,
    'Submission?select=*,user:User!Submission_userId_fkey(id,username,fullName,email),exercise:Exercise(id,title,type,validationCriteria,course:Course(id,title))&order=createdAt.desc'
  );
  if (!res.ok) return jsonRes({ error: 'Failed to fetch submissions queue.' }, 500);
  const rows = (await res.json()) as any[];
  return jsonRes(rows || []);
};
