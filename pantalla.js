'use strict';

/* El juego se amolda a la pantalla: en vertical, una columna; acostado, dos columnas y
   botones al lado (.low). La app y el juego instalado se abren siempre en horizontal.
   Se carga antes que la página para que aparezca ya con su disposición. */
const stage = {
  touch: window.matchMedia('(pointer: coarse)'),
  isApp: navigator.userAgent.includes('ParchmentBlitzApp'), // en la app de Android, que ya abre así
  low: false,    // disposición apaisada: dos columnas y botones al lado
  width: 0,
  height: 0,

  fit() {
    const { innerWidth: w, innerHeight: h } = window;
    const field = document.activeElement;
    // El teclado puede encoger la ventana: mientras se escribe no se cambia de postura
    if (field && field.matches('input') && this.wide === w && this.width) return;
    this.wide = w;
    this.width = w;
    this.height = h;
    this.low = this.width > this.height && (this.touch.matches || this.height < 560);
    const root = document.documentElement;
    root.classList.toggle('low', this.low);
    root.classList.toggle('squat', this.low && this.height < 350);
    root.classList.toggle('upright', !this.low && this.width < 600);
    root.classList.toggle('short', this.height <= 700);
    for (const n of [360, 390, 460, 600, 768, 900, 1080]) root.classList.toggle('min-' + n, this.width >= n);
    root.style.setProperty('--w', this.width + 'px');
    root.style.setProperty('--h', this.height + 'px');
    window.dispatchEvent(new Event('stage'));
  },

  /** Vuelve arriba. En un teléfono se desplaza el contenido, no la ventana. */
  top() {
    window.scrollTo(0, 0);
    document.querySelector('main').scrollTop = 0;
  },

  /** Pantalla completa con el teléfono acostado, que es cuando la barra del navegador estorba. Si el jugador sale, no se le insiste. */
  async fill() {
    const root = document.documentElement;
    if (this.isApp || !this.touch.matches || !this.low || this.refused || document.fullscreenElement || !root.requestFullscreen) return;
    if (window.matchMedia('(display-mode: fullscreen)').matches) return; // ya la ocupa: pedirlo solo haría salir un aviso
    try { await root.requestFullscreen({ navigationUI: 'hide' }); } catch { /* no se puede */ }
  },

  start() {
    // Se mira al abrir: en el navegador la página se puede ampliar, por quien lo necesite para leer
    const installed = this.isApp || document.referrer.startsWith('android-app://com.parchmentblitz.app') || window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    document.documentElement.classList.toggle('no-zoom', installed);
    this.fit();
    window.addEventListener('resize', () => this.fit());
    this.touch.addEventListener('change', () => this.fit());
    document.addEventListener('focusout', () => setTimeout(() => this.fit()));
    document.addEventListener('click', () => this.fill(), true);
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !document.hidden) this.refused = true; });
    // Solo lo admite el juego instalado; en el navegador manda la postura del teléfono
    try { window.screen.orientation.lock('landscape').catch(() => {}); } catch { /* este navegador no sabe */ }
  }
};
stage.start();
