// Despierta a los teléfonos de un jugador cuando le pasa algo estando fuera (ver private.ring en schema.sql).
// La base de datos manda solo el número del aviso, que se recoge una vez: llamarla sin uno válido no hace nada.
// El mensaje no lleva datos: el teléfono pregunta qué hay de nuevo con device_news.
// La llave de Firebase (el JSON completo de la cuenta de servicio) está en el secreto FCM_KEY.
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const base64 = (data: Uint8Array | string) =>
  btoa(typeof data === 'string' ? data : String.fromCharCode(...data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function database(name: string, args: unknown) {
  const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  if (!response.ok) throw new Error(`${name} ${response.status}`);
  return response.status === 204 ? null : response.json();
}

let pass = { token: '', until: 0 }; // sirve una hora: se guarda entre llamadas
async function signIn(key: { client_email: string; private_key: string }) {
  const now = Math.floor(Date.now() / 1000);
  if (pass.until > now + 60) return pass.token;
  const unsigned = base64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.'
    + base64(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  const der = Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const signer = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signer, new TextEncoder().encode(unsigned)));
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + base64(signature) })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(`Google ${response.status} ${result.error}`);
  pass = { token: result.access_token, until: now + result.expires_in };
  return pass.token;
}

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') return reply(405, { error: 'method' });
  const raw = Deno.env.get('FCM_KEY');
  if (!raw) return reply(503, { error: 'no_key' });
  const { id } = await request.json().catch(() => ({}));
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) return reply(400, { error: 'bad_request' });
  try {
    const tokens: string[] = await database('take_ring', { p_id: id }) || [];
    if (!tokens.length) return reply(404, { error: 'not_found' });
    const key = JSON.parse(raw);
    const access = await signIn(key);
    const gone: string[] = [];
    await Promise.all(tokens.map(async (token) => {
      const response = await fetch(`https://fcm.googleapis.com/v1/projects/${key.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + access, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token, data: { n: '1' }, android: { priority: 'HIGH', ttl: '86400s', collapse_key: 'n' } } })
      });
      const result = await response.text();
      if (response.ok) return;
      // El teléfono desinstaló la app o su dirección ya no vale
      if (response.status === 404 || /SENDER_ID_MISMATCH|registration token/.test(result)) gone.push(token);
      else console.error('fcm', response.status, result.slice(0, 300));
    }));
    if (gone.length) await database('drop_push', { p_tokens: gone });
    return reply(200, { sent: tokens.length - gone.length });
  } catch (error) {
    console.error(String(error));
    return reply(502, { error: 'try_again' });
  }
});
