import { SupabaseEnv, sbFetch, signJwt, getSupabaseConfig, jsonRes, genId } from '../../_lib/supabase';

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const { jwtSecret } = getSupabaseConfig(env);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const email = String(body.email || '').trim().toLowerCase();
  const username = String(body.username || email.split('@')[0] || 'learner').trim().toLowerCase();
  const fullName = String(body.fullName || username).trim();
  const password = String(body.password || '');

  if (!email || !email.includes('@')) return jsonRes({ error: 'A valid email is required.' }, 400);
  if (password.length < 6) return jsonRes({ error: 'Password must be at least 6 characters.' }, 400);

  // Check duplicate email
  const dupRes = await sbFetch(env, `User?email=eq.${encodeURIComponent(email)}&select=id&limit=1`);
  const dup = (await dupRes.json().catch(() => [])) as any[];
  if (dup?.length) return jsonRes({ error: 'An account with this email already exists.' }, 409);

  const roleRes = await sbFetch(env, 'Role?name=eq.LEARNER&select=id,name&limit=1');
  const roles = (await roleRes.json()) as any[];
  if (!roles?.length) return jsonRes({ error: 'LEARNER role is not configured.' }, 500);

  // Store SHA-256 hash in edge runtime (no bcrypt binary needed)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`soh:${email}:${password}`));
  const passwordHash =
    'sha256:' + Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');

  const id = genId('usr');
  const now = new Date().toISOString();
  const createRes = await sbFetch(env, 'User', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      id,
      email,
      username,
      fullName,
      passwordHash,
      roleId: roles[0].id,
      reputation: 10,
      createdAt: now,
      updatedAt: now,
    }),
  });

  if (!createRes.ok) {
    const txt = await createRes.text();
    return jsonRes({ error: `Registration failed: ${txt.slice(0, 180)}` }, 400);
  }

  const user = { id, email, username, fullName, role: 'LEARNER', reputation: 10 };
  const token = await signJwt(
    { id: user.id, email: user.email, role: user.role, username: user.username, fullName: user.fullName },
    jwtSecret
  );
  return jsonRes({ token, user }, 201);
};
