import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../../_lib/supabase';

export const onRequestPost = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  const postId = String(params.id || '');
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }
  const commentId = String(body.commentId || '');
  if (!commentId) return jsonRes({ error: 'commentId is required.' }, 400);

  const postRes = await sbFetch(env, `Post?id=eq.${encodeURIComponent(postId)}&select=id,authorId&limit=1`);
  const posts = (await postRes.json()) as any[];
  if (!posts?.length) return jsonRes({ error: 'Post not found.' }, 404);

  const role = String(authUser.role || '').toUpperCase();
  if (posts[0].authorId !== authUser.id && role !== 'ADMIN' && role !== 'INSTRUCTOR' && role !== 'MODERATOR') {
    return jsonRes({ error: 'Not authorized to accept a solution.' }, 403);
  }

  await sbFetch(env, `Comment?postId=eq.${encodeURIComponent(postId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ isAcceptedSolution: false }),
  });
  await sbFetch(env, `Comment?id=eq.${encodeURIComponent(commentId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ isAcceptedSolution: true }),
  });
  await sbFetch(env, `Post?id=eq.${encodeURIComponent(postId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'RESOLVED' }),
  });

  return jsonRes({ success: true });
};
