import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../../_lib/supabase';

export const onRequestPost = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Please sign in to reply.' }, 401);

  const postId = String(params.id || '');
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const content = String(body.content || '').trim();
  if (content.length < 2) return jsonRes({ error: 'Comment must be at least 2 characters.' }, 400);

  const id = genId('cmt');
  const now = new Date().toISOString();
  const parentId = body.parentId ? String(body.parentId) : null;

  const insertRes = await sbFetch(env, 'Comment', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      id,
      content,
      postId,
      authorId: authUser.id,
      parentId,
      isAcceptedSolution: false,
      createdAt: now,
      updatedAt: now,
    }),
  });

  if (!insertRes.ok) {
    const errTxt = await insertRes.text();
    return jsonRes({ error: `Failed to post reply: ${errTxt.slice(0, 180)}` }, 500);
  }

  return jsonRes(
    {
      id,
      content,
      postId,
      parentId,
      isAcceptedSolution: false,
      createdAt: now,
      author: {
        id: authUser.id,
        username: authUser.username,
        fullName: authUser.fullName,
        role: { name: authUser.role },
      },
      voteScore: 0,
      userVote: 0,
      replies: [],
    },
    201
  );
};
