// Cloudflare Worker: swaps Google login codes and refresh tokens for access tokens.
// It stores nothing. The refresh token is encrypted and handed to the browser,
// and only this Worker can decrypt it.
//
// Settings > Variables and Secrets:
//   CLIENT_ID        (text)    Google OAuth client ID
//   ALLOWED_ORIGINS  (text)    e.g. https://yourname.github.io,http://localhost:5173
//   CLIENT_SECRET    (secret)  Google OAuth client secret
//   SESSION_KEY      (secret)  32 random bytes in base64: openssl rand -base64 32

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
    if (!origin || !allowed.includes(origin)) {
      return new Response('Forbidden', { status: 403 });
    }

    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    const json = (data, status = 200) => Response.json(data, { status, headers });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'invalid_json' }, 400);
    }

    try {
      switch (new URL(request.url).pathname) {
        case '/exchange':
          return await exchange(body, env, json);
        case '/refresh':
          return await refresh(body, env, json);
        case '/logout':
          return await logout(body, env, json);
        default:
          return json({ error: 'not_found' }, 404);
      }
    } catch (err) {
      console.error(err);
      return json({ error: 'temporary_error' }, 502);
    }
  },
};

// First login: authorization code -> access token + encrypted refresh token
async function exchange({ code, code_verifier, redirect_uri }, env, json) {
  if (!code || !code_verifier || !redirect_uri) return json({ error: 'missing_fields' }, 400);

  const { ok, status, data } = await askGoogle(env, {
    grant_type: 'authorization_code',
    code,
    code_verifier,
    redirect_uri,
  });
  if (!ok) return json({ error: data.error ?? 'google_error' }, status >= 500 ? 502 : 400);
  if (!data.refresh_token) return json({ error: 'no_refresh_token' }, 400);

  return json({
    access_token: data.access_token,
    expires_in: data.expires_in,
    scope: data.scope,
    session: await seal(data.refresh_token, env.SESSION_KEY),
  });
}

// Every later visit: encrypted refresh token -> new access token
async function refresh({ session }, env, json) {
  const refreshToken = await unseal(session, env.SESSION_KEY);
  if (!refreshToken) return json({ error: 'login_required' }, 401);

  const { ok, data } = await askGoogle(env, {
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });
  // Only invalid_grant means the login is really gone. Anything else can be retried.
  if (data.error === 'invalid_grant') return json({ error: 'login_required' }, 401);
  if (!ok) {
    console.error('Google refresh failed:', data.error);
    return json({ error: 'temporary_error' }, 502);
  }
  return json({ access_token: data.access_token, expires_in: data.expires_in });
}

async function logout({ session }, env, json) {
  const refreshToken = await unseal(session, env.SESSION_KEY);
  if (refreshToken) {
    await fetch(REVOKE_URL, { method: 'POST', body: new URLSearchParams({ token: refreshToken }) });
  }
  return json({ ok: true });
}

async function askGoogle(env, params) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env.CLIENT_ID,
      client_secret: env.CLIENT_SECRET,
      ...params,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// AES-GCM encryption, output as base64(iv + ciphertext)
const toBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

const importKey = (b64) =>
  crypto.subtle.importKey('raw', toBytes(b64), 'AES-GCM', false, ['encrypt', 'decrypt']);

async function seal(text, keyB64) {
  const key = await importKey(keyB64);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)),
  );
  return btoa(String.fromCharCode(...iv, ...encrypted));
}

async function unseal(sealed, keyB64) {
  // A bad SESSION_KEY should surface as a server error, so import it outside the try.
  const key = await importKey(keyB64);
  try {
    const bytes = toBytes(sealed);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(0, 12) },
      key,
      bytes.slice(12),
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null; // missing, altered, or encrypted with an older key
  }
}
