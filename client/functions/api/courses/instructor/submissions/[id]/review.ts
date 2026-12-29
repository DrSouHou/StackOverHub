import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../../../../_lib/supabase';

export const onRequestPost = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  const role = String(authUser?.role || '').toUpperCase();
  if (!authUser || (role !== 'INSTRUCTOR' && role !== 'ADMIN')) {
    return jsonRes({ error: 'Instructor or Admin access required.' }, 403);
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const status = String(body.status || 'PASSED').toUpperCase();
  const patchRes = await sbFetch(env, `Submission?id=eq.${encodeURIComponent(params.id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      status,
      score: body.score !== undefined ? Number(body.score) : undefined,
      feedback: body.feedback || '',
      reviewedById: authUser.id,
      reviewedAt: new Date().toISOString(),
    }),
  });
  if (!patchRes.ok) return jsonRes({ error: 'Failed to review submission.' }, 500);
  const updated = (await patchRes.json()) as any[];
  const sub = updated[0];

  // Issue verifiable certificate when requested and passed
  if (body.issueCertificate && status === 'PASSED' && sub?.userId) {
    const skillRes = await sbFetch(env, 'Skill?select=id&limit=1');
    const skills = (await skillRes.json().catch(() => [])) as any[];
    if (skills?.length) {
      const hashBuf = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(`${sub.userId}:${sub.exerciseId}:${Date.now()}`)
      );
      const verificationHash = Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const certNum = `SOH-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      await sbFetch(env, 'Certificate', {
        method: 'POST',
        body: JSON.stringify({
          id: genId('cert'),
          certificateNumber: certNum,
          userId: sub.userId,
          skillId: skills[0].id,
          criteriaLevel: 'VALIDATED',
          verificationHash,
          status: 'VALID',
          issueDate: new Date().toISOString(),
        }),
      });
    }
  }

  return jsonRes({ success: true, submission: sub });
};
