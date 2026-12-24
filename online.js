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
  user: null,
  nickname: null,

  /** Google solo puede devolver al jugador a una página web, no a un archivo. */
  get canSignIn() { return Boolean(this.client) && /^https?:$/.test(window.location.protocol); },

  /** Recupera la sesión guardada o termina el regreso desde Google. */
  async init() {
    if (!window.supabase) return;
    this.client = window.supabase.createClient(ONLINE_CONFIG.URL, ONLINE_CONFIG.KEY, { auth: { flowType: 'pkce' } });
    const { data } = await this.client.auth.getSession();
    this.user = data.session ? data.session.user : null;
    this.client.auth.onAuthStateChange((event, session) => { this.user = session ? session.user : null; });
    if (!this.user) return;
    // El apodo guardado evita esperar a la red; se actualiza en segundo plano
    this.nickname = store.get('nick') || null;
    const refresh = this.call('get_nickname').then((name) => this.setNickname(name)).catch(() => {});
    if (!this.nickname) await refresh;
  },

  setNickname(name) {
    this.nickname = name || null;
    store.set('nick', name || '');
  },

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
    this.setNickname(null);
  }
};
