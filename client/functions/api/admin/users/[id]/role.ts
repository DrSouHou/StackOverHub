import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../../../_lib/supabase';

export const onRequestPatch = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser || String(authUser.role).toUpperCase() !== 'ADMIN') {
    return jsonRes({ error: 'Admin access required.' }, 403);
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const roleName = String(body.roleName || '').toUpperCase();
  const roleRes = await sbFetch(env, `Role?name=eq.${encodeURIComponent(roleName)}&select=id,name&limit=1`);
  const roles = (await roleRes.json().catch(() => [])) as any[];
  if (!roles?.length) return jsonRes({ error: 'Invalid role name.' }, 400);

  const patchRes = await sbFetch(env, `User?id=eq.${encodeURIComponent(params.id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ roleId: roles[0].id }),
  });
  if (!patchRes.ok) return jsonRes({ error: 'Failed to update user role.' }, 500);
  return jsonRes({ success: true, role: roleName });
};
