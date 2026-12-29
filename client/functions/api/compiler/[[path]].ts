interface Env {
  COMPILER_API_KEY?: string;
}

export const onRequest = async (context: {
  request: Request;
  env: Env;
  params: { path?: string[] | string };
}) => {
  const pathParam = context.params.path;
  const subPath = Array.isArray(pathParam) ? pathParam.join('/') : pathParam || '';
  const url = new URL(context.request.url);
  const trailingSlash = url.pathname.endsWith('/') ? '/' : '';
  const targetUrl = `https://api.onlinecompiler.io/api/${subPath}${trailingSlash}`;

  const incomingAuth = context.request.headers.get('Authorization');
  const apiKey =
    (incomingAuth && !incomingAuth.startsWith('Bearer ') ? incomingAuth.trim() : '') ||
    (context.env.COMPILER_API_KEY || '').trim();

  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'COMPILER_API_KEY is not configured on the server.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const headers: Record<string, string> = {
    Authorization: apiKey,
    Accept: 'application/json',
  };

  let body: string | undefined;
  if (context.request.method !== 'GET' && context.request.method !== 'HEAD') {
    headers['Content-Type'] = 'application/json';
    body = await context.request.text();
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: context.request.method,
      headers,
      body,
    });
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('Content-Type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ offline: true, error: err?.message || 'OnlineCompiler unreachable' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
