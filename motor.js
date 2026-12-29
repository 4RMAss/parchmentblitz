'use strict';

/* Motor gráfico. No sabe nada de ParchmentBlitz: sirve tal cual para otro juego.

     const stage = new motor.Stage(canvas, { sharp: 2 });
     stage.start((step) => { stage.sprite(picture, x, y, w, h); stage.disc(x, y, 10, '#d4af37'); });

   Dibuja con la tarjeta gráfica (WebGL): junta todo lo que puede en un solo envío, así que mil figuras cuestan casi lo mismo
   que una. Las medidas van en píxeles de la página, o en las unidades que se elijan con view(). Si el teléfono va justo, baja
   solo la nitidez; si se pierde el contexto gráfico, lo rehace. Trae imágenes, figuras suaves, trazos, telas que se doblan,
   partículas, movimientos (go), toques (touch), sombreadores de pantalla completa (Shade) y un planeta en 3D (Globe). */
const motor = (() => {
  const TAU = Math.PI * 2;
  const FLOATS = 10; // x, y, u, v, ancho, alto, radio, aro, suavidad y color
  const MOST = 6000; // figuras por envío

  const VERTEX = `attribute vec4 a;attribute vec4 b;attribute float c;attribute vec4 k;uniform vec4 view;
    varying vec2 uv;varying vec4 box;varying float soft;varying vec4 tint;
    void main(){uv=a.zw;box=b;soft=c;tint=k;gl_Position=vec4(a.xy*view.xy+view.zw,0.,1.);}`;
  const PRECISION = `#ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    `;
  const FRAGMENT = PRECISION + `varying vec2 uv;varying vec4 box;varying float soft;varying vec4 tint;uniform sampler2D image;
    void main(){
      vec4 color=texture2D(image,uv,-.6);
      if(soft>0.){
        vec2 q=abs(uv)-box.xy+box.z;
        float d=length(max(q,0.))+min(max(q.x,q.y),0.)-box.z;
        if(box.w>0.)d=abs(d+box.w*.5)-box.w*.5;
        float full=clamp(.5-d/soft,0.,1.);
        color=vec4(soft>3.?full*full*(3.-2.*full):full);
      }
      gl_FragColor=color*tint;
    }`;

  /* ---- Colores: '#rgb', '#rrggbb' o [r, g, b], de 0 a 255 ---- */
  const known = new Map();
  function rgb(color) {
    if (Array.isArray(color)) return color;
    let value = known.get(color);
    if (!value) {
      const hex = color.slice(1).length === 3 ? color.slice(1).replace(/./g, '$&$&') : color.slice(1);
      known.set(color, value = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)));
    }
    return value;
  }
  const mix = (from, to, part) => { const [a, b] = [rgb(from), rgb(to)]; return a.map((v, i) => v + (b[i] - v) * part); };

  /* ---- Ritmos de un movimiento, de 0 a 1 ---- */
  const ease = {
    line: (k) => k,
    in: (k) => k * k * k,
    out: (k) => 1 - (1 - k) ** 3,
    both: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2),
    back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, // se pasa un poco y vuelve
    bounce(k) {
      const n = 7.5625;
      if (k < 1 / 2.75) return n * k * k;
      if (k < 2 / 2.75) return n * (k -= 1.5 / 2.75) * k + 0.75;
      if (k < 2.5 / 2.75) return n * (k -= 2.25 / 2.75) * k + 0.9375;
      return n * (k -= 2.625 / 2.75) * k + 0.984375;
    }
  };

  function compile(gl, vertex, fragment) {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    const at = {};
    return { program, uniform: (name) => (name in at ? at[name] : (at[name] = gl.getUniformLocation(program, name))) };
  }

  /** Una imagen en la tarjeta gráfica: de un <img>, un lienzo o, sin nada, un punto blanco. */
  class Picture {
    constructor(stage, source, { smooth = true, tile = false, mips = false } = {}) {
      Object.assign(this, { stage, source, smooth, tile, mips });
      this.width = source ? source.naturalWidth || source.width : 1;
      this.height = source ? source.naturalHeight || source.height : 1;
      this.load();
    }

    load() {
      const { gl } = this.stage;
      this.texture = gl.createTexture();
      this.send();
      const isPower = [this.width, this.height].every((side) => (side & (side - 1)) === 0);
      const fit = this.smooth ? gl.LINEAR : gl.NEAREST;
      const edge = this.tile && isPower ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      if (this.mips && isPower) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, this.mips && isPower ? gl.LINEAR_MIPMAP_LINEAR : fit);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fit);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, edge);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, edge);
    }

    /** Vuelve a enviar la imagen, si su lienzo cambió. */
    send() {
      const { gl } = this.stage;
      this.stage.flush();
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (this.source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.source);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    }

    drop() {
      this.stage.gl.deleteTexture(this.texture);
      this.stage.pictures.delete(this);
    }
  }

  class Stage {
    /** sharp: nitidez máxima (puntos por píxel); most: puntos en total; fps: imágenes por segundo, 0 las que dé la pantalla;
        ownSize: el lienzo se ajusta solo a su tamaño en la página. */
    constructor(canvas, { sharp = 2, most = 3e6, fps = 0, ownSize = true, alpha = true } = {}) {
      const gl = canvas.getContext('webgl', { alpha, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
      if (!gl) throw new Error('webgl');
      Object.assign(this, { canvas, gl, sharp, most, fps, ownSize, quality: 1, width: 0, height: 0, scale: 1, time: 0, pictures: new Set(), shades: new Set(), moves: [], parts: [], pace: [], stack: [], glyphs: new Map(), frameId: 0 });
      this.data = new ArrayBuffer(MOST * 4 * FLOATS * 4);
      this.floats = new Float32Array(this.data);
      this.bytes = new Uint32Array(this.data);
      this.count = 0;
      this.frame = this.frame.bind(this);
      this.identity();
      this.build();
      canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); this.isLost = true; });
      canvas.addEventListener('webglcontextrestored', () => {
        this.isLost = false;
        this.build();
        this.pictures.forEach((picture) => picture.load());
        this.shades.forEach((shade) => shade.build());
        this.isFit = false;
      });
      if (ownSize && window.ResizeObserver) (this.watcher = new ResizeObserver(() => { this.isFit = false; })).observe(canvas);
    }

    build() {
      const { gl } = this;
      this.main = compile(gl, VERTEX, FRAGMENT);
      ['a', 'b', 'c', 'k'].forEach((name, i) => gl.bindAttribLocation(this.main.program, i, name));
      gl.linkProgram(this.main.program);
      this.points = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      this.order = gl.createBuffer();
      const order = new Uint16Array(MOST * 6);
      for (let i = 0, at = 0; i < MOST; i++, at += 4) order.set([at, at + 1, at + 2, at + 1, at + 3, at + 2], i * 6);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.order);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (!this.white) this.white = this.picture(null);
      this.image = this.white;
    }

    /** Prepara una imagen para dibujarla. */
    picture(source, options) {
      const picture = new Picture(this, source, options);
      this.pictures.add(picture);
      return picture;
    }

    /** Un texto o un emoji como imagen; se dibuja una vez y se guarda. size: alto en unidades. */
    glyph(text, size, { font = 'sans-serif', color = '#fff', weight = 400 } = {}) {
      const key = [text, size, font, color, weight].join('|');
      if (this.glyphs.has(key)) return this.glyphs.get(key);
      const sheet = document.createElement('canvas');
      const high = Math.min(512, Math.ceil(size * this.scale * 1.3));
      let pen = sheet.getContext('2d');
      const type = `${weight} ${high / 1.3}px ${font}`;
      pen.font = type;
      sheet.width = Math.ceil(pen.measureText(text).width) + 8;
      sheet.height = high;
      pen = sheet.getContext('2d');
      Object.assign(pen, { font: type, fillStyle: color, textAlign: 'center', textBaseline: 'middle' });
      pen.fillText(text, sheet.width / 2, high * 0.54);
      const picture = this.picture(sheet);
      picture.wide = sheet.width / high * size * 1.3; // medidas al dibujarlo
      picture.high = size * 1.3;
      this.glyphs.set(key, picture);
      return picture;
    }

    /* ---- Tamaño ---- */
    /** Ajusta el lienzo a width × height píxeles de la página. */
    fit(width = this.canvas.clientWidth, height = this.canvas.clientHeight) {
      if (!width || !height) return false;
      this.scale = Math.max(1, Math.min(this.sharp, window.devicePixelRatio || 1, Math.sqrt(this.most / (width * height))) * this.quality);
      Object.assign(this, { width, height, isFit: true });
      const [wide, high] = [Math.round(width * this.scale), Math.round(height * this.scale)];
      if (this.canvas.width !== wide || this.canvas.height !== high) Object.assign(this.canvas, { width: wide, height: high });
      this.view(1, 0, 0);
      this.glyphs.forEach((picture) => picture.drop());
      this.glyphs.clear();
      return true;
    }

    /** Unidades del dibujo: zoom, píxeles por unidad; x e y, dónde queda su origen, en píxeles. */
    view(zoom, x, y) { this.eye = { zoom, x, y }; }

    /** De un punto de la página (evento) a unidades del dibujo. */
    spot(event) {
      const box = this.canvas.getBoundingClientRect();
      const { zoom, x, y } = this.eye;
      return { x: ((event.clientX - box.left) * this.width / box.width - x) / zoom, y: ((event.clientY - box.top) * this.height / box.height - y) / zoom };
    }

    /* ---- Reloj ---- */
    /** draw(step): dibuja un fotograma; step, segundos desde el anterior. Si el juego pone en calm una función y da true, nada se mueve: se deja el último, para no gastar batería. */
    start(draw) {
      this.draw = draw || this.draw;
      this.last = this.beat = 0;
      this.pace = [];
      if (!this.frameId) this.frameId = requestAnimationFrame(this.frame);
    }

    stop() {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
    }

    frame(now) {
      this.frameId = requestAnimationFrame(this.frame);
      if (this.isLost) return;
      this.measure(now);
      if (this.fps && this.last && now - this.last < 1000 / this.fps - 5) return;
      const step = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
      this.last = now;
      if (this.isFit && this.calm && this.calm()) return;
      this.render(step);
    }

    /** Un fotograma entero, con el reloj del motor o cuando lo pida el juego. */
    render(step) {
      if (this.isLost || !this.isFit && !this.fit()) return;
      this.time += step;
      this.move(step);
      this.clear();
      this.draw(step);
      this.flush();
    }

    clear() {
      const { gl, canvas } = this;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.identity();
    }

    /** Si no llega a unas 40 imágenes por segundo, baja la nitidez; slower avisa cuando ya no puede bajar más. */
    measure(now) {
      const gap = this.beat ? now - this.beat : 0;
      this.beat = now;
      if (!gap || gap > 400) return;
      this.pace.push(gap);
      if (this.pace.length < 90) return;
      const mean = this.pace.slice(20).reduce((sum, ms) => sum + ms, 0) / 70;
      this.pace = [];
      if (mean < 26) return;
      if (this.quality > 0.5 && this.scale > 1) { this.quality *= 0.75; this.isFit = false; } else if (this.slower) this.slower(mean);
    }

    /** Suelta la memoria de la tarjeta gráfica. */
    close() {
      this.stop();
      if (this.watcher) this.watcher.disconnect();
      const lose = this.gl.getExtension('WEBGL_lose_context');
      this.isLost = true;
      if (lose) lose.loseContext();
    }

    /* ---- Posición, giro y tamaño de lo que se dibuja ---- */
    identity() { this.at = [1, 0, 0, 1, 0, 0]; this.stack.length = 0; }
    save() { this.stack.push(this.at.slice()); }
    restore() { this.at = this.stack.pop() || [1, 0, 0, 1, 0, 0]; }
    translate(x, y) { const m = this.at; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
    turn(angle) {
      const [cos, sin, [a, b, c, d]] = [Math.cos(angle), Math.sin(angle), this.at];
      this.at.splice(0, 4, a * cos + c * sin, b * cos + d * sin, c * cos - a * sin, d * cos - b * sin);
    }
    grow(x, y = x) { const m = this.at; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; }

    /* ---- Lotes ---- */
    use(picture) {
      if (picture === this.image) return;
      this.flush();
      this.image = picture;
    }

    /** Cuatro puntos: lista de [x, y, u, v]. end: la medida de alto en el segundo y el cuarto. */
    quad(p, wide, high, round, ring, soft, tint, end = high) {
      if (this.count === MOST) this.flush();
      const { floats, bytes, at: [a, b, c, d, e, f] } = this;
      let i = this.count++ * 4 * FLOATS;
      for (let n = 0; n < 16; n += 4) {
        floats[i] = a * p[n] + c * p[n + 1] + e;
        floats[i + 1] = b * p[n] + d * p[n + 1] + f;
        floats[i + 2] = p[n + 2];
        floats[i + 3] = p[n + 3];
        floats[i + 4] = wide;
        floats[i + 5] = n % 8 ? end : high;
        floats[i + 6] = round;
        floats[i + 7] = ring;
        floats[i + 8] = soft;
        bytes[i + 9] = tint;
        i += FLOATS;
      }
    }

    /** Color listo para enviar. add: 1, se suma a lo de debajo, como la luz. */
    tint(color, alpha = 1, add = 0) {
      const [r, g, b] = rgb(color);
      alpha = Math.max(0, Math.min(1, alpha));
      return (r * alpha | 0) | (g * alpha | 0) << 8 | (b * alpha | 0) << 16 | (255 * alpha * (1 - add) | 0) << 24;
    }

    flush() {
      if (!this.count) return;
      const { gl, main, eye, canvas, scale } = this;
      gl.useProgram(main.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.floats.subarray(0, this.count * 4 * FLOATS));
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.order);
      [[4, gl.FLOAT, false, 0], [4, gl.FLOAT, false, 16], [1, gl.FLOAT, false, 32], [4, gl.UNSIGNED_BYTE, true, 36]].forEach(([size, type, norm, from], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, type, norm, FLOATS * 4, from);
      });
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.image.texture);
      const [w, h] = [canvas.width / 2, canvas.height / 2];
      gl.uniform4f(main.uniform('view'), eye.zoom * scale / w, -eye.zoom * scale / h, eye.x * scale / w - 1, 1 - eye.y * scale / h);
      gl.drawElements(gl.TRIANGLES, this.count * 6, gl.UNSIGNED_SHORT, 0);
      this.count = 0;
    }

    /* ---- Lo que se puede dibujar ---- */
    /** Una imagen centrada en x, y. from: [x, y, ancho, alto] del trozo, en píxeles de la imagen. */
    sprite(picture, x, y, wide, high, { turn = 0, alpha = 1, color = '#fff', add = 0, from = null, flip = false } = {}) {
      this.use(picture);
      let [l, t, r, b] = from ? [from[0] / picture.width, from[1] / picture.height, (from[0] + from[2]) / picture.width, (from[1] + from[3]) / picture.height] : [0, 0, 1, 1];
      if (flip) [l, r] = [r, l];
      const [cos, sin, w, h] = [Math.cos(turn), Math.sin(turn), wide / 2, high / 2];
      const [wx, wy, hx, hy] = [w * cos, w * sin, -h * sin, h * cos];
      this.quad([x - wx - hx, y - wy - hy, l, t, x + wx - hx, y + wy - hy, r, t, x - wx + hx, y - wy + hy, l, b, x + wx + hx, y + wy + hy, r, b], 0, 0, 0, 0, 0, this.tint(color, alpha, add));
    }

    /** Un texto de glyph(), centrado. */
    text(text, x, y, size, { alpha = 1, turn = 0, ...look } = {}) {
      const picture = this.glyph(text, size, look);
      this.sprite(picture, x, y, picture.wide, picture.high, { alpha, turn });
    }

    /** Caja de esquinas redondas, centrada. ring: solo el borde, de ese grosor; soft: borde difuminado, para sombras y luces. */
    box(x, y, wide, high, round, color, { turn = 0, alpha = 1, ring = 0, soft = 0, add = 0 } = {}) {
      const edge = Math.max(soft, 1 / (this.eye.zoom * this.scale * Math.hypot(this.at[0], this.at[1])));
      const [w, h] = [wide / 2, high / 2];
      const [ow, oh] = [w + edge, h + edge];
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const [wx, wy, hx, hy] = [ow * cos, ow * sin, -oh * sin, oh * cos];
      this.quad([x - wx - hx, y - wy - hy, -ow, -oh, x + wx - hx, y + wy - hy, ow, -oh, x - wx + hx, y - wy + hy, -ow, oh, x + wx + hx, y + wy + hy, ow, oh],
        w, h, Math.min(round, w, h), ring, edge, this.tint(color, alpha, add));
    }

    disc(x, y, radius, color, look) { this.box(x, y, radius * 2, radius * 2, radius, color, look); }

    /** Óvalo: un disco aplastado. */
    oval(x, y, wide, high, color, look) {
      this.save();
      this.translate(x, y);
      this.grow(1, high / wide);
      this.disc(0, 0, wide, color, look);
      this.restore();
    }

    /** Un resplandor. */
    glow(x, y, radius, color, alpha = 1) { this.disc(x, y, radius / 2, color, { alpha, soft: radius, add: 1 }); }

    line(x1, y1, x2, y2, width, color, look) {
      const far = Math.hypot(x2 - x1, y2 - y1);
      this.box((x1 + x2) / 2, (y1 + y2) / 2, far + width, width, width / 2, color, { ...look, turn: Math.atan2(y2 - y1, x2 - x1) });
    }

    /** Trazo seguido por una lista de [x, y]. width puede ser una función de 0 a 1, para afinar las puntas. */
    path(points, width, color, { alpha = 1, add = 0 } = {}) {
      const edge = 1 / (this.eye.zoom * this.scale * Math.hypot(this.at[0], this.at[1]));
      const last = points.length - 1;
      const tint = this.tint(color, alpha, add);
      let old = null;
      points.forEach(([x, y], i) => {
        const [ax, ay] = points[Math.max(0, i - 1)];
        const [bx, by] = points[Math.min(last, i + 1)];
        const far = Math.hypot(bx - ax, by - ay) || 1;
        const half = (typeof width === 'function' ? width(i / last) : width) / 2;
        const [nx, ny] = [-(by - ay) / far * (half + edge), (bx - ax) / far * (half + edge)];
        const now = [x - nx, y - ny, x + nx, y + ny, half];
        if (old) this.quad([old[0], old[1], 0, -old[4] - edge, now[0], now[1], 0, -half - edge, old[2], old[3], 0, old[4] + edge, now[2], now[3], 0, half + edge], 1e4, old[4], 0, 0, edge, tint, half);
        old = now;
      });
    }

    /** Curva de Bézier de tres puntos, como lista para path(). */
    curve(x0, y0, x1, y1, x2, y2, steps = 8) {
      return Array.from({ length: steps + 1 }, (_, i) => {
        const [k, m] = [i / steps, 1 - i / steps];
        return [m * m * x0 + 2 * m * k * x1 + k * k * x2, m * m * y0 + 2 * m * k * y1 + k * k * y2];
      });
    }

    /** Una imagen como una tela: bend(u, v) da dónde queda cada punto, en unidades. */
    cloth(picture, columns, rows, bend, { alpha = 1, color = '#fff' } = {}) {
      this.use(picture);
      const tint = this.tint(color, alpha);
      const spots = [];
      for (let row = 0; row <= rows; row++) for (let column = 0; column <= columns; column++) spots.push(bend(column / columns, row / rows));
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const at = row * (columns + 1) + column;
          const [a, b, c, d] = [spots[at], spots[at + 1], spots[at + columns + 1], spots[at + columns + 2]];
          const [l, r, t, u] = [column / columns, (column + 1) / columns, row / rows, (row + 1) / rows];
          this.quad([a[0], a[1], l, t, b[0], b[1], r, t, c[0], c[1], l, u, d[0], d[1], r, u], 0, 0, 0, 0, 0, tint);
        }
      }
    }

    /* ---- Movimientos ---- */
    /** Lleva los valores de target hasta los de to en esos segundos. Da una promesa que se cumple al llegar. */
    go(target, to, seconds, { how = 'both', late = 0 } = {}) {
      return new Promise((done) => {
        this.moves = this.moves.filter((move) => move.target !== target || !Object.keys(to).some((key) => key in move.to));
        this.moves.push({ target, to, seconds, how: ease[how], age: -late, from: null, done });
      });
    }

    move(step) {
      const over = [];
      this.moves = this.moves.filter((move) => {
        move.age += step;
        if (move.age < 0) return true;
        if (!move.from) move.from = Object.fromEntries(Object.keys(move.to).map((key) => [key, move.target[key]]));
        const part = Math.min(1, move.age / move.seconds);
        for (const key of Object.keys(move.to)) move.target[key] = move.from[key] + (move.to[key] - move.from[key]) * move.how(part);
        if (part === 1) over.push(move.done);
        return part < 1;
      });
      over.forEach((done) => done());
    }

    /* ---- Partículas ---- */
    /** draw: función que la dibuja, (parte, x, y, tamaño, giro, transparencia); sin ella, un brillo de ese color. */
    spray(x, y, { many = 12, color = '#ffd873', speed = 120, angle = 0, open = TAU, fall = 0, drag = 0, life = 0.8, size = 8, grow = 0.3, spin = 0, late = 0, draw = null, add = 1 } = {}) {
      for (let i = 0; i < many; i++) {
        const way = angle + (Math.random() - 0.5) * open;
        const fast = speed * (0.35 + Math.random() * 0.65);
        this.parts.push({ x, y, vx: Math.cos(way) * fast, vy: Math.sin(way) * fast, fall, drag, age: -late * Math.random(), life: life * (0.6 + Math.random() * 0.4), size: size * (0.6 + Math.random() * 0.4), grow, turn: Math.random() * TAU, spin: spin * (Math.random() - 0.5), color: Array.isArray(color) ? color[i % color.length] : color, draw, add });
      }
    }

    drawParts(step) {
      this.parts = this.parts.filter((part) => {
        part.age += step;
        if (part.age <= 0) return true;
        const slow = Math.exp(-part.drag * step);
        part.vx *= slow;
        part.vy = part.vy * slow + part.fall * step;
        part.x += part.vx * step;
        part.y += part.vy * step;
        part.turn += part.spin * step;
        const done = part.age / part.life;
        if (done >= 1) return false;
        const size = part.size * (1 + (part.grow - 1) * done);
        const alpha = Math.min(1, done * 10, (1 - done) * 2.2);
        if (part.draw) part.draw(part, part.x, part.y, size, part.turn, alpha);
        else this.disc(part.x, part.y, size / 2, part.color, { alpha, soft: size * 0.5, add: part.add });
        return true;
      });
    }

    /* ---- Toques ---- */
    /** down, move, up y tap reciben { x, y } en unidades del dibujo; pinch, cuánto se abren los dedos (1: nada), el punto
        que queda entre ellos, en píxeles del lienzo, y cuánto se movió. */
    touch({ down, move, up, tap, pinch }) {
      const { canvas } = this;
      const fingers = new Map();
      const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
      const middle = () => { const [a, b] = [...fingers.values()]; const box = canvas.getBoundingClientRect(); return { x: (a.x + b.x) / 2 - box.left, y: (a.y + b.y) / 2 - box.top }; };
      let [start, wide, isTap, mid] = [null, 0, false, null];
      canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', (event) => {
        if (event.button) return;
        try { canvas.setPointerCapture(event.pointerId); } catch { /* ya se levantó */ }
        fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        isTap = fingers.size === 1;
        if (fingers.size === 2) { wide = spread(); mid = middle(); if (up) up(null); }
        if (fingers.size > 1) return;
        start = { x: event.clientX, y: event.clientY };
        if (down) down(this.spot(event), event);
      });
      canvas.addEventListener('pointermove', (event) => {
        if (!fingers.has(event.pointerId)) { if (event.pointerType === 'mouse' && move) move(this.spot(event), event, false); return; }
        fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (fingers.size === 2) {
          const now = spread();
          const at = middle();
          if (pinch && wide) pinch(now / wide, at, at.x - mid.x, at.y - mid.y);
          [wide, mid] = [now, at];
          return;
        }
        if (fingers.size > 2 || !start) return;
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 9) isTap = false;
        if (move) move(this.spot(event), event, true);
      });
      const end = (event) => {
        if (!fingers.delete(event.pointerId)) return;
        if (fingers.size) { start = null; return; }
        const spot = event.type === 'pointerup' ? this.spot(event) : null;
        if (up) up(spot, event);
        if (isTap && spot && tap) tap(spot, event);
      };
      for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, end);
      if (pinch) canvas.addEventListener('wheel', (event) => { event.preventDefault(); const box = canvas.getBoundingClientRect(); pinch(Math.exp(-event.deltaY * 0.0015), { x: event.clientX - box.left, y: event.clientY - box.top }, 0, 0); }, { passive: false });
    }
  }

  /** Un sombreador que pinta todo el lienzo: agua, niebla, cielos. code: main() con «at» (0 a 1, desde arriba a la izquierda),
      «size» (píxeles) y «time». pictures: { nombre: imagen }, para usarlas en él. */
  class Shade {
    constructor(stage, code, pictures = {}) {
      Object.assign(this, { stage, code, pictures });
      stage.shades.add(this);
      this.build();
    }

    build() {
      const { gl } = this.stage;
      const names = Object.keys(this.pictures).map((name) => `uniform sampler2D ${name};`).join('');
      this.main = compile(gl, 'attribute vec2 a;varying vec2 at;void main(){at=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0.,1.);}', PRECISION + 'varying vec2 at;uniform vec2 size;uniform float time;' + names + this.code);
      this.corners = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    }

    /** values: { nombre: número o lista de 2 a 4 }. */
    draw(values = {}) {
      const { stage, main } = this;
      const { gl, canvas } = stage;
      stage.flush();
      gl.useProgram(main.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
      const a = gl.getAttribLocation(main.program, 'a');
      for (let i = 0; i < 4; i++) if (i !== a) gl.disableVertexAttribArray(i);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(main.uniform('size'), canvas.width, canvas.height);
      gl.uniform1f(main.uniform('time'), stage.time);
      for (const [name, value] of Object.entries(values)) gl[`uniform${value.length || 1}fv`](main.uniform(name), [].concat(value));
      Object.entries(this.pictures).forEach(([name, picture], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, picture.texture);
        gl.uniform1i(main.uniform(name), i);
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.activeTexture(gl.TEXTURE0);
    }

    drop() { this.stage.shades.delete(this); }
  }

  /** Ruido suave que se repite, de 128 × 128: cuatro tramas distintas en rojo, verde, azul y transparencia no. */
  function noise(stage) {
    const SIDE = 128;
    const sheet = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
    const pen = sheet.getContext('2d');
    const image = pen.createImageData(SIDE, SIDE);
    let seed = 7;
    const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let band = 0; band < 3; band++) {
      const total = new Float32Array(SIDE * SIDE);
      for (const [cells, weight] of [[4, 0.5], [8, 0.3], [16, 0.2]]) {
        const grid = Array.from({ length: cells * cells }, chance);
        for (let y = 0; y < SIDE; y++) {
          for (let x = 0; x < SIDE; x++) {
            const [gx, gy] = [x / SIDE * cells, y / SIDE * cells];
            const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
            const [fx, fy] = [gx - ix, gy - iy].map((k) => k * k * (3 - 2 * k));
            const at = (dx, dy) => grid[(iy + dy) % cells * cells + (ix + dx) % cells];
            total[y * SIDE + x] += weight * ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy);
          }
        }
      }
      total.forEach((value, i) => { image.data[i * 4 + band] = value * 255; });
    }
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
    pen.putImageData(image, 0, 0);
    return stage.picture(sheet, { tile: true, mips: true });
  }

  /* ---------- Un planeta en 3D ---------- */
  const RAD = Math.PI / 180;
  /** Punto de la esfera (radio 1) de una latitud y una longitud. */
  const toBall = (lat, lon) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
  /** Kilómetros entre dos puntos de la Tierra. */
  const kilometers = (a, b) => {
    const [p, q] = [toBall(a.lat, a.lon), toBall(b.lat, b.lon)];
    return 6371 * Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
  };

  /** El punto que hay entre dos lugares, por el camino corto. part: de 0 (el primero) a 1. */
  const middle = (a, b, part = 0.5) => {
    const [p, q] = [toBall(a.lat, a.lon), toBall(b.lat, b.lon)];
    const far = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) || 1e-6;
    const [x, y, z] = [0, 1, 2].map((i) => (p[i] * Math.sin((1 - part) * far) + q[i] * Math.sin(part * far)) / Math.sin(far));
    return { lat: Math.asin(Math.max(-1, Math.min(1, y))) / RAD, lon: Math.atan2(x, z) / RAD };
  };

  class Globe {
    /** picture: el mapa, con las longitudes de -180 a 180 a lo ancho. Se dibuja centrado en x, y con ese radio. */
    constructor(stage, picture) {
      Object.assign(this, { stage, picture, lat: 10, lon: -40, zoom: 1, x: 0, y: 0, radius: 100, spin: { lat: 0, lon: 0 }, isIdle: true });
      stage.shades.add(this);
      this.build();
    }

    build() {
      const { gl } = this.stage;
      this.main = compile(gl, `attribute vec2 a;uniform mat3 turn;uniform vec4 view;varying vec2 uv;varying vec3 face;varying vec3 ball;
        void main(){
          float lat=(.5-a.y)*3.14159265;float lon=(a.x-.5)*6.2831853;
          ball=vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon));
          face=turn*ball;uv=a;
          gl_Position=vec4(face.xy*view.xy+view.zw,-face.z*.5,1.);
        }`, PRECISION + `varying vec2 uv;varying vec3 face;varying vec3 ball;uniform sampler2D image;uniform float radius;uniform float time;
        void main(){
          if(face.z<0.)discard;
          vec3 n=normalize(face);
          vec3 color=texture2D(image,uv).rgb;
          float sea=smoothstep(.02,.12,color.b-color.r);
          float wave=sin(ball.x*60.+time*.9)*sin(ball.y*70.-time*.7)*sin(ball.z*64.+time*.5);
          vec3 light=normalize(vec3(-.45,.55,.75));
          float day=dot(n,light);
          vec3 lit=color*(.42+.72*smoothstep(-.35,1.,day))*vec3(1.05,1.01,.94);
          float shine=pow(max(0.,dot(reflect(-light,normalize(n+vec3(wave,-wave,0.)*.03*sea)),vec3(0.,0.,1.))),24.);
          lit+=vec3(1.,.92,.7)*shine*(.06+.34*sea);
          float rim=pow(1.-n.z,3.);
          lit=mix(lit,vec3(.62,.83,.86),rim*(.35+.4*smoothstep(-.3,.8,day)));
          float edge=clamp((1.-length(face.xy))*radius,0.,1.);
          gl_FragColor=vec4(lit*edge,edge);
        }`);
      const [WIDE, HIGH] = [128, 64];
      const spots = [];
      const order = [];
      for (let row = 0; row <= HIGH; row++) for (let column = 0; column <= WIDE; column++) spots.push(column / WIDE, row / HIGH);
      for (let row = 0; row < HIGH; row++) for (let column = 0; column < WIDE; column++) { const at = row * (WIDE + 1) + column; order.push(at, at + 1, at + WIDE + 1, at + 1, at + WIDE + 2, at + WIDE + 1); }
      this.count = order.length;
      this.points = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spots), gl.STATIC_DRAW);
      this.order = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.order);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
    }

    get size() { return this.radius * this.zoom; }

    /** Giro que pone delante la latitud y la longitud elegidas; por filas. */
    get turn() {
      const [sa, ca, so, co] = [Math.sin(this.lat * RAD), Math.cos(this.lat * RAD), Math.sin(this.lon * RAD), Math.cos(this.lon * RAD)];
      return [[co, 0, -so], [-sa * so, ca, -sa * co], [ca * so, sa, ca * co]];
    }

    /** Dónde se ve un punto de la Tierra: { x, y, z }; con z negativa, queda por detrás. high: altura sobre el suelo, en radios. */
    find(lat, lon, high = 0) {
      const p = toBall(lat, lon);
      const [x, y, z] = this.turn.map((row) => row[0] * p[0] + row[1] * p[1] + row[2] * p[2]);
      return { x: this.x + x * this.size * (1 + high), y: this.y - y * this.size * (1 + high), z };
    }

    /** El punto de la Tierra que hay bajo x, y, o null si cae fuera. */
    pick(x, y) {
      const [fx, fy] = [(x - this.x) / this.size, (this.y - y) / this.size];
      const far = fx * fx + fy * fy;
      if (far >= 1) return null;
      const f = [fx, fy, Math.sqrt(1 - far)];
      const m = this.turn;
      const p = [0, 1, 2].map((i) => m[0][i] * f[0] + m[1][i] * f[1] + m[2][i] * f[2]);
      return { lat: Math.asin(Math.max(-1, Math.min(1, p[1]))) / RAD, lon: Math.atan2(p[0], p[2]) / RAD };
    }

    /** Arrastrar: dx y dy, lo que se movió el dedo. */
    drag(dx, dy, step = 0) {
      const k = 1 / (this.size * RAD);
      this.lon -= dx * k / Math.max(0.35, Math.cos(this.lat * RAD));
      this.lat = Math.max(-85, Math.min(85, this.lat + dy * k));
      if (step) this.spin = { lon: -dx * k / step / Math.max(0.35, Math.cos(this.lat * RAD)), lat: dy * k / step };
      this.isIdle = false;
    }

    /** Vuela hasta un punto por el camino corto. */
    fly(lat, lon, seconds = 1.1, zoom = this.zoom) {
      this.spin = { lat: 0, lon: 0 };
      this.lon = ((this.lon - lon + 540) % 360 + 360) % 360 - 180 + lon;
      return this.stage.go(this, { lat: Math.max(-85, Math.min(85, lat)), lon, zoom }, seconds);
    }

    draw(step) {
      const { stage, main } = this;
      const { gl, eye, canvas, scale } = stage;
      const slow = Math.exp(-3.2 * step);
      this.lon += this.spin.lon * step;
      this.lat = Math.max(-85, Math.min(85, this.lat + this.spin.lat * step));
      this.spin.lon *= slow;
      this.spin.lat *= slow;
      // Un halo de aire detrás
      stage.disc(this.x, this.y, this.size * 1.012, '#8fd0dc', { alpha: 0.5, soft: this.size * 0.13 });
      stage.flush();
      gl.useProgram(main.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.order);
      const a = gl.getAttribLocation(main.program, 'a');
      for (let i = 0; i < 4; i++) if (i !== a) gl.disableVertexAttribArray(i);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const m = this.turn;
      gl.uniformMatrix3fv(main.uniform('turn'), false, [0, 1, 2].flatMap((i) => [m[0][i], m[1][i], m[2][i]]));
      const zoom = eye.zoom * scale;
      const [w, h] = [canvas.width / 2, canvas.height / 2];
      gl.uniform4f(main.uniform('view'), this.size * zoom / w, this.size * zoom / h, (this.x * zoom + eye.x * scale) / w - 1, 1 - (this.y * zoom + eye.y * scale) / h);
      gl.uniform1f(main.uniform('radius'), this.size * zoom);
      gl.uniform1f(main.uniform('time'), stage.time);
      gl.bindTexture(gl.TEXTURE_2D, this.picture.texture);
      gl.uniform1i(main.uniform('image'), 0);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.CULL_FACE);
    }

    /** Arco sobre el suelo de un punto a otro. part: cuánto se ha dibujado. */
    arc(a, b, width, color, part = 1, look) {
      const [p, q] = [toBall(a.lat, a.lon), toBall(b.lat, b.lon)];
      const far = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) || 1e-6;
      const steps = Math.max(8, Math.ceil(far * 24));
      const m = this.turn;
      let line = [];
      const close = () => { if (line.length > 1) this.stage.path(line, width, color, look); line = []; };
      for (let i = 0; i <= steps * part; i++) {
        const k = i / steps;
        const [u, v] = [Math.sin((1 - k) * far) / Math.sin(far), Math.sin(k * far) / Math.sin(far)];
        const s = [0, 1, 2].map((n) => p[n] * u + q[n] * v);
        const high = 1 + Math.sin(k * Math.PI) * Math.min(0.22, far * 0.16);
        const [x, y, z] = m.map((row) => (row[0] * s[0] + row[1] * s[1] + row[2] * s[2]) * high);
        if (z < 0 && Math.hypot(x, y) < 1) close(); else line.push([this.x + x * this.size, this.y - y * this.size]);
      }
      close();
    }
  }

  let works = null;
  return {
    Stage, Shade, Globe, noise, ease, mix, kilometers, middle,
    /** ¿Puede este aparato? Se prueba una sola vez. */
    get works() {
      if (works === null) {
        try {
          const gl = document.createElement('canvas').getContext('webgl');
          works = Boolean(gl);
          if (gl && gl.getExtension('WEBGL_lose_context')) gl.getExtension('WEBGL_lose_context').loseContext();
        } catch { works = false; }
      }
      return works;
    },
    between: (low, high) => low + Math.random() * (high - low),
    pick: (list) => list[Math.floor(Math.random() * list.length)],
    /** Una imagen ya descargada y lista. */
    async load(src) {
      const image = Object.assign(new Image(), { src });
      await image.decode();
      return image;
    }
  };
})();
