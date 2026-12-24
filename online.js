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

const online = {
  client: null,
  status: 'loading', // loading | ready | failed
  user: null,
  nickname: null,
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
      this.client = window.supabase.createClient(ONLINE_CONFIG.URL, ONLINE_CONFIG.KEY, { auth: { flowType: 'pkce' } });
      const { data } = await this.client.auth.getSession();
      this.user = data.session ? data.session.user : null;
      this.client.auth.onAuthStateChange((event, session) => { this.user = session ? session.user : null; });
      if (this.user) await Promise.all([this.loadProfile(), this.loadShop().catch(() => {})]);
      this.status = 'ready';
    } catch {
      this.status = 'failed';
    }
  },

  async loadProfile() {
    const profile = await this.call('get_profile', {}, 2);
    this.nickname = profile ? profile.nickname : null;
  },

  async loadShop() {
    const { items, wallet, bonus, gifts, saved, notices = [] } = await this.call('get_shop', {}, 1);
    const fresh = notices.filter(({ notice }) => !this.notices.has(notice));
    fresh.forEach(({ notice }) => this.notices.add(notice));
    Object.assign(this, { items, wallet, bonus: bonus || this.bonus, gifts: this.gifts.concat(fresh, gifts || []), streakSaved: saved || this.streakSaved });
  },

  /** Retrato de la tienda o, si no lleva ninguno, la foto de su cuenta de Google. */
  get avatar() { return (this.wallet && this.wallet.avatar) || (this.user && this.user.user_metadata && this.user.user_metadata.avatar_url) || ''; },

  /** Llama a una función del servidor. "retries" solo para las que se pueden repetir sin riesgo. */
  async call(name, args = {}, retries = 0) {
    if (!this.client) throw new Error('offline');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ONLINE_CONFIG.TIMEOUT_MS);
    const { data, error } = await this.client.rpc(name, args).abortSignal(controller.signal);
    clearTimeout(timer);
    if (!error) return data;
    if (retries > 0 && error.code !== 'P0001') { // P0001: el servidor rechazó la petición
      await new Promise((resolve) => setTimeout(resolve, 500));
      return this.call(name, args, retries - 1);
    }
    throw new Error(error.message);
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
  }
};
