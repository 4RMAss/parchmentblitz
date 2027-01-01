'use strict';

/* =========================================================
   ParchmentBlitz · conexión con Supabase (cuentas y ranking)
   ========================================================= */
const ONLINE_CONFIG = {
  // Datos públicos: la seguridad está en supabase/schema.sql.
  // Nunca pongas aquí una clave "sb_secret_" o "service_role".
  URL: 'https://qtpvcwrtxgoxjgsujzvm.supabase.co',
  KEY: 'sb_publishable_joZsHtr7rZLyzISYPaHkzQ_UXQ4v1L9',
  TIMEOUT_MS: 6000
};

/** Peticiones a Supabase. La sesión se mide con el reloj del aparato, que puede estar mal puesto. */
async function request(url, options) {
  // Los demás idiomas se piden aparte: el servidor manda siempre las preguntas en español e inglés
  if (String(url).includes('/rpc/') && state.lang !== 'es') options.headers.set('x-lang', state.lang);
  const response = await fetch(url, options);
  if (!String(url).includes('/auth/v1/token') || (!response.ok && response.status !== 429)) return response;
  const body = await response.json();
  // Sin expires_at, la librería lo calcula con el reloj del aparato. Con la hora del servidor, un teléfono
  // adelantado renovaba la sesión en cada consulta hasta llegar al límite de Supabase, y se cerraba sola
  delete body.expires_at;
  // Con un 429 la librería borraría la sesión; con un 503 espera y lo vuelve a intentar
  return new Response(JSON.stringify(body), { status: response.ok ? 200 : 503, headers: { 'content-type': 'application/json' } });
}

const online = {
  client: null,
  status: 'loading', // loading | ready | failed | offline (se juega sin internet)
  user: null,
  nickname: null,
  kingdom: null,    // resumen para el inicio: { name, level, guardian, ready, harmed, news }
  story: null,      // resumen del modo historia: { done, stars, total }
  minis: null,      // y de los minijuegos: { stars, total }
  mine: null,       // y de la mina: { best, pot }
  wallet: null,      // monedas, diamantes, comodines y artículos; null sin cuenta
  items: [],         // lo que se vende en la tienda
  bonus: 0,          // diamantes de la racha de 7 días, pendientes de anunciar
  gifts: [],         // regalos por fecha y mensajes, pendientes de anunciar
  notices: new Set(), // mensajes que ya se recibieron
  friends: null,     // respuesta de get_friends: amigos, solicitudes, retos y resultados

  /** Recupera la sesión guardada o termina el regreso desde Google. */
  async init() {
    try {
      // Google solo puede devolver al jugador a una página web, no a un archivo
      if (!window.supabase || !/^https?:$/.test(window.location.protocol)) throw new Error('offline');
      this.client = window.supabase.createClient(ONLINE_CONFIG.URL, ONLINE_CONFIG.KEY, { auth: { flowType: 'pkce' }, global: { fetch: request } });
      const { data, error } = await this.client.auth.getSession();
      if (error && error.name === 'AuthRetryableFetchError') throw error; // sin internet no se pudo renovar, pero la sesión sigue guardada
      if (this.status !== 'loading') return; // tardó tanto que ya se juega sin internet
      this.user = data.session ? data.session.user : null;
      this.client.auth.onAuthStateChange((event, session) => { if (!pocket.on) this.user = session ? session.user : null; });
      if (this.user) await Promise.all([this.loadProfile(), this.loadShop().catch(() => {})]);
      if (this.status === 'loading') this.status = 'ready';
    } catch {
      if (this.status === 'loading') this.status = 'failed';
    }
  },

  async loadProfile() {
    const profile = await this.call('get_profile', {}, 2);
    this.nickname = profile ? profile.nickname : null;
  },

  async loadShop() {
    const { items, wallet, packs, rates = null, bonus, gifts, saved, kingdom = null, story: path = null, minis = null, mine: dig = null, notices = [] } = await this.call('get_shop', {}, 1);
    const fresh = notices.filter(({ notice }) => !this.notices.has(notice));
    fresh.forEach(({ notice }) => this.notices.add(notice));
    Object.assign(this, { items, wallet, packs, rates, kingdom, story: path, minis, mine: dig, bonus: bonus || this.bonus, gifts: this.gifts.concat(fresh, gifts || []), streakSaved: saved || this.streakSaved });
    if (wallet) { lessons.sync(); alerts.entered = Date.now(); }
    pocket.keep();
  },

  /** Retrato de la tienda o, si no lleva ninguno, la foto de su cuenta de Google. */
  get avatar() { return (this.wallet && this.wallet.avatar) || (this.user && this.user.user_metadata && this.user.user_metadata.avatar_url) || ''; },

  /** Llama a una función del servidor. "retries" solo para las que se pueden repetir sin riesgo. */
  async call(name, args = {}, retries = 0, renewed = false) {
    const id = args.p_game || args.p_run || args.p_id;
    if (near.owns(id)) return near.call(name, args);
    if (pocket.on || pocket.owns(id)) return pocket.call(name, args);
    if (!this.client) throw Object.assign(new Error('offline'), { lost: true });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ONLINE_CONFIG.TIMEOUT_MS);
    const { data, error } = await this.client.rpc(name, args).abortSignal(controller.signal);
    clearTimeout(timer);
    if (!error) return data;
    if (error.message === 'JWT expired' && !renewed) { // el aparato cambió de hora: no se llegó a ejecutar
      await this.client.auth.refreshSession();
      return this.call(name, args, retries, true);
    }
    if (retries > 0 && error.code !== 'P0001') { // P0001: el servidor rechazó la petición
      await new Promise((resolve) => setTimeout(resolve, 500));
      return this.call(name, args, retries - 1, renewed);
    }
    throw Object.assign(new Error(error.message), { lost: !error.code || Number(error.code) === 20 }); // lost: no llegó al servidor (20: se agotó la espera)
  },

  async signIn(returnTo) {
    const { error } = await this.client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: returnTo } });
    if (error) throw error;
  },

  async signOut() {
    await this.client.auth.signOut({ scope: 'local' });
    this.user = null;
    this.nickname = null;
    this.wallet = null;
    this.gifts = [];
    this.notices.clear();
    this.friends = null;
    pocket.forget();
  }
};
