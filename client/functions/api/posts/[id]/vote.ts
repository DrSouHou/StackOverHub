import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../../_lib/supabase';

export const onRequestPost = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Please sign in to vote.' }, 401);

  const postId = String(params.id || '');
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const value = Number(body.value);
  if (![1, -1, 0].includes(value)) return jsonRes({ error: 'Invalid vote value.' }, 400);
  const commentId = body.commentId ? String(body.commentId) : null;

  const filter = commentId
    ? `Vote?userId=eq.${encodeURIComponent(authUser.id)}&commentId=eq.${encodeURIComponent(commentId)}`
    : `Vote?userId=eq.${encodeURIComponent(authUser.id)}&postId=eq.${encodeURIComponent(postId)}`;

  const existingRes = await sbFetch(env, `${filter}&select=id&limit=1`);
  const existing = (await existingRes.json()) as any[];

  if (value === 0) {
    if (existing?.length) await sbFetch(env, `Vote?id=eq.${encodeURIComponent(existing[0].id)}`, { method: 'DELETE' });
  } else if (existing?.length) {
    await sbFetch(env, `Vote?id=eq.${encodeURIComponent(existing[0].id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
  } else {
    await sbFetch(env, 'Vote', {
      method: 'POST',
      body: JSON.stringify({
        id: genId('vote'),
        userId: authUser.id,
        postId: commentId ? null : postId,
        commentId,
        value,
      }),
    });
  }

  return jsonRes({ success: true, vote: value });
};
