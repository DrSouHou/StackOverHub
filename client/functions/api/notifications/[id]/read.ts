import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../../_lib/supabase';

export const onRequestPatch = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  await sbFetch(
    env,
    `Notification?id=eq.${encodeURIComponent(params.id)}&userId=eq.${encodeURIComponent(authUser.id)}`,
    { method: 'PATCH', body: JSON.stringify({ isRead: true }) }
  );
  return jsonRes({ success: true });
};
