'use strict';

/* Siempre en horizontal. Si un teléfono o una tableta están en vertical, el juego
   entero se dibuja girado; en Android, al primer toque pasa a pantalla completa con
   el giro fijado y entonces lo gira el propio sistema (teclado incluido).
   Se carga antes que la página para que nada se vea un instante en vertical. */
const stage = {
  touch: window.matchMedia('(pointer: coarse)'),
  isApp: navigator.userAgent.includes('ParchmentBlitzApp'), // en la app de Android, que ya abre así
  turned: false, // el juego se está dibujando girado
  low: false,    // disposición apaisada: dos columnas y botones al lado
  width: 0,      // tamaño del juego, no de la pantalla
  height: 0,

  fit() {
    const { innerWidth: w, innerHeight: h } = window;
    const field = document.activeElement;
    // El teclado puede encoger la ventana: mientras se escribe no se cambia de postura
    if (field && field.matches('input') && this.wide === w && this.width) return;
    this.wide = w;
    this.turned = this.touch.matches && h > w;
    this.width = this.turned ? h : w;
    this.height = this.turned ? w : h;
    this.low = this.width > this.height && (this.touch.matches || this.height < 560);
    const root = document.documentElement;
    root.classList.toggle('turned', this.turned);
    root.classList.toggle('low', this.low);
    root.classList.toggle('short', this.height <= 700);
    for (const n of [360, 390, 460, 600, 768, 900]) root.classList.toggle('min-' + n, this.width >= n);
    root.style.setProperty('--w', this.width + 'px');
    root.style.setProperty('--h', this.height + 'px');
    window.dispatchEvent(new Event('stage'));
  },

  /** Como getBoundingClientRect, pero en coordenadas del juego. */
  rect(element) {
    const box = element.getBoundingClientRect();
    return this.turned ? new DOMRect(box.top, this.height - box.right, box.height, box.width) : box;
  },

  /** Punto del juego que se ha tocado. */
  point({ clientX, clientY }) {
    return this.turned ? { x: clientY, y: this.height - clientX } : { x: clientX, y: clientY };
  },

  /** Vuelve arriba. En un teléfono se desplaza el contenido, no la ventana. */
  top() {
    window.scrollTo(0, 0);
    document.querySelector('main').scrollTop = 0;
  },

  /** Pantalla completa y giro fijado. Si el jugador sale, no se le insiste. */
  async fill() {
    const root = document.documentElement;
    const lock = window.screen.orientation && window.screen.orientation.lock;
    // Ya ocupa la pantalla y está en horizontal: pedirlo solo haría salir un aviso del navegador
    if (this.isApp || (!this.turned && window.matchMedia('(display-mode: fullscreen)').matches)) return;
    if (!this.touch.matches || !lock || this.refused || document.fullscreenElement || !root.requestFullscreen) return;
    try {
      await root.requestFullscreen({ navigationUI: 'hide' });
      await window.screen.orientation.lock('landscape');
    } catch { /* no se puede: sigue girado con CSS */ }
  },

  start() {
    this.fit();
    window.addEventListener('resize', () => this.fit());
    this.touch.addEventListener('change', () => this.fit());
    document.addEventListener('focusout', () => setTimeout(() => this.fit()));
    document.addEventListener('click', () => this.fill(), true);
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !document.hidden) this.refused = true; });
    // En la app instalada se puede fijar el giro sin tocar nada
    try { window.screen.orientation.lock('landscape').catch(() => {}); } catch { /* este navegador no sabe */ }
  }
};
stage.start();
