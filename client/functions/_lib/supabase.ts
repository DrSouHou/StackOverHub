export interface SupabaseEnv {
  SUPABASE_URL?: string;
  SUPABASE_KEY?: string;
  JWT_SECRET?: string;
}

export function getSupabaseConfig(env: SupabaseEnv) {
  const url = (env.SUPABASE_URL || 'https://riprjddckchyxkpzeuud.supabase.co').replace(/\/$/, '');
  const key = (env.SUPABASE_KEY || '').trim();
  const jwtSecret = (env.JWT_SECRET || 'stackoverhub-craftsman-editorial-secret-key-2026').trim();
  return { url, key, jwtSecret };
}

export async function sbFetch(
  env: SupabaseEnv,
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const { url, key } = getSupabaseConfig(env);
  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  return fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers,
  });
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): string {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  return atob(padded);
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signJwt(payload: Record<string, any>, secret: string): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 })
  );
  const data = `${header}.${body}`;
  const key = await getHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return `${data}.${base64UrlEncode(new Uint8Array(sig))}`;
}

export async function verifyJwt(token: string, secret: string): Promise<Record<string, any> | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const data = `${parts[0]}.${parts[1]}`;
    const key = await getHmacKey(secret);
    const sigStr = base64UrlDecode(parts[2]);
    const sigBytes = new Uint8Array(sigStr.length);
    for (let i = 0; i < sigStr.length; i++) sigBytes[i] = sigStr.charCodeAt(i);
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(data));
    if (!valid) return null;
    const payload = JSON.parse(base64UrlDecode(parts[1]));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getRequestUser(request: Request, env: SupabaseEnv): Promise<{ id: string; email: string; role: string; username: string; fullName: string } | null> {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const { jwtSecret } = getSupabaseConfig(env);
  const payload = await verifyJwt(token, jwtSecret);
  if (!payload || !payload.id) return null;
  return {
    id: String(payload.id),
    email: String(payload.email || ''),
    role: String(payload.role || 'LEARNER'),
    username: String(payload.username || ''),
    fullName: String(payload.fullName || ''),
  };
}

export function jsonRes(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export function genId(prefix = 'cf'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
