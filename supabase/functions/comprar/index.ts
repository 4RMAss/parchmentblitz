// Entrega los diamantes comprados en la app de Android.
// Google firma cada compra con la clave privada de la app; aquí se comprueba con
// la pública, así que nadie puede inventarse una compra. Cada una se entrega una sola vez.
const PACKAGE = 'com.parchmentblitz.app';
// Play Console → Monetizar con Play → Configuración de monetización → Licencias. No es secreta.
const PLAY_KEY = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxRz5XQ+Dq/Zm2fQFdwqz8EOJWn/iAZ2DG0qlm4HJ9Sz8Gsjpb/PXO7psHVqVndp3w0UoF+2YT1ObV57Eltrtc6LgC2kljpmKcIPmSFcdPHbnlMFHaorLGjQgn8mmoVxsu4rrinrzepzzO0oE06xft1jj38MB0dpX7NTAzH6entyUcskGKtWH4tB7eG85ZZxxCbDPQOmkGdeH3k5DyVgBCrI0P9AHBxlgFNDuUaXX+DknuniZ4by8zSU8EgYLiUA1Kpl9aoKf8LiRIRHEMqi/uvBmQauOMjQFQIm6s/XryJhgDxxX76LQ4e7f+j3SM581mIBBeiXNlW/HfJHvSWTEkQIDAQAB';

const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function isSigned(data: string, signature: string) {
  if (!PLAY_KEY) return false;
  const key = await crypto.subtle.importKey('spki', bytes(PLAY_KEY), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-1' }, false, ['verify']);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(signature), new TextEncoder().encode(data));
}

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') return reply(405, { error: 'method' });
  let purchase;
  try {
    const { data, signature } = await request.json();
    if (!await isSigned(data, signature)) return reply(403, { error: 'bad_signature' });
    purchase = JSON.parse(data);
  } catch {
    return reply(400, { error: 'bad_request' });
  }
  if (purchase.packageName !== PACKAGE) return reply(403, { error: 'bad_package' });
  if (purchase.purchaseState) return reply(409, { error: 'not_paid' }); // 4: pago pendiente

  const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const response = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/credit_purchase', {
    method: 'POST',
    headers: { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_token: purchase.purchaseToken || purchase.token,
      p_order: purchase.orderId || null,
      p_product: purchase.productId,
      p_quantity: purchase.quantity || 1,
      p_user: purchase.obfuscatedAccountId || null
    })
  });
  const result = await response.json();
  if (response.ok) return reply(200, { diamonds: result });
  console.error('credit_purchase', response.status, result.message);
  // P0001: el servidor la rechazó y repetir no sirve; lo demás es un fallo pasajero
  return result.code === 'P0001' ? reply(422, { error: result.message }) : reply(503, { error: 'try_again' });
});
