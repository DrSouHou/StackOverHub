import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  await sbFetch(
    env,
    `Notification?userId=eq.${encodeURIComponent(authUser.id)}&isRead=eq.false`,
    { method: 'PATCH', body: JSON.stringify({ isRead: true }) }
  );
  return jsonRes({ success: true });
};
