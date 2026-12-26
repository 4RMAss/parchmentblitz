'use strict';

/* ---------- Chat de las salas ----------
   Se escribe antes de empezar y al terminar; durante la partida, no. Los mensajes llegan
   con el estado de la sala: 'chat' es null cuando está cerrado (ver private.chat_room en
   supabase/schema.sql). El panel va arriba para que el teclado no tape lo que se escribe,
   y por eso lo último sale primero. */
const CHAT_TEXT = {
  es: {
    chat: 'Chat',
    chatTitle: 'Chat de la sala',
    chatWrite: 'Escribe un mensaje',
    chatSend: 'Enviar',
    chatEmpty: 'Todavía no hay mensajes.',
    chatNote: 'Solo lo ven los de esta sala y se borra en un día. No compartas datos personales.',
    chatNew: '{name}: {text}',
    chatReport: 'Denunciar el mensaje de {name}',
    chatAsk: '¿Denunciar este mensaje? Ya no verás lo que escriba {name} en esta sala.',
    chatYes: 'Denunciar',
    chatNo: 'No',
    chatReported: 'Mensaje denunciado. Gracias por avisar.',
    chatFailed: 'No se pudo enviar. Inténtalo de nuevo.',
    slow_down: 'Vas muy rápido. Espera unos segundos.',
    chat_closed: 'El chat se abre otra vez al terminar la partida.',
    chat_muted: 'Varias personas denunciaron tus mensajes. Podrás escribir de nuevo mañana.',
    chatQuick: ['¡Hola!', '¿Listos?', '¡Vamos!', '¡Buena partida!', '¿Otra?']
  },
  en: {
    chat: 'Chat',
    chatTitle: 'Room chat',
    chatWrite: 'Write a message',
    chatSend: 'Send',
    chatEmpty: 'No messages yet.',
    chatNote: 'Only people in this room can see it, and it is deleted within a day. Do not share personal details.',
    chatNew: '{name}: {text}',
    chatReport: 'Report {name}’s message',
    chatAsk: 'Report this message? You will no longer see what {name} writes in this room.',
    chatYes: 'Report',
    chatNo: 'No',
    chatReported: 'Message reported. Thanks for letting us know.',
    chatFailed: 'It could not be sent. Try again.',
    slow_down: 'You are going too fast. Wait a few seconds.',
    chat_closed: 'The chat opens again when the game ends.',
    chat_muted: 'Several people reported your messages. You can write again tomorrow.',
    chatQuick: ['Hi!', 'Ready?', 'Let’s go!', 'Good game!', 'Again?']
  }
};

const chat = {
  id: '',          // identificador del jugador en la sala
  messages: null,  // null: cerrado
  together: false, // hay alguien más en la sala
  open: false,
  readTo: 0,       // último mensaje visto
  asking: 0,       // mensaje que se va a denunciar
  busy: false,
  drawn: '',

  get available() {
    return Boolean(this.messages) && (this.together || this.messages.length > 0) && ['team', 'results', 'run', 'realm'].includes(state.screen);
  },
  get last() { return this.messages && this.messages.length ? this.messages[this.messages.length - 1].id : 0; },
  get unread() { return (this.messages || []).filter((m) => !m.me && m.id > this.readTo); },

  /** Lo que trae cada consulta de la sala. */
  receive(id, messages, together) {
    if (id !== this.id) Object.assign(this, { id, messages: null, readTo: 0, asking: 0 });
    if (messages && messages.length && messages[messages.length - 1].id < this.last) messages = this.messages; // anterior a lo último que se envió
    const before = this.unread.length;
    this.messages = messages || null;
    this.together = together;
    if (this.unread.length > before && !this.open && this.available) sound.click();
    this.render();
  },

  render() {
    if (this.open && !this.available) { this.toggle(false); return; }
    if (this.open) this.readTo = this.last;
    const { unread } = this;
    const latest = unread[unread.length - 1];
    document.querySelectorAll('[data-chat]').forEach((button) => {
      button.hidden = !this.available;
      button.setAttribute('aria-expanded', String(this.open));
      button.classList.toggle('has-news', Boolean(latest));
      button.querySelector('.chat-label').textContent = latest ? t('chatNew', latest) : t('chat');
      const count = button.querySelector('.chat-count');
      count.hidden = !latest;
      count.textContent = unread.length;
    });
    if (this.open) this.draw();
  },

  draw() {
    const now = JSON.stringify([state.lang, this.messages, this.asking]);
    if (now === this.drawn) return;
    this.drawn = now;
    $('chatInput').placeholder = t('chatWrite');
    $('chatQuick').replaceChildren(...TEXT[state.lang].chatQuick.map((text) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.addEventListener('click', () => this.say(text));
      return button;
    }));
    const rows = this.messages.map((message) => (message.id === this.asking ? this.question(message) : this.row(message))).reverse();
    if (!rows.length) rows.push(Object.assign(document.createElement('li'), { className: 'chat-empty', textContent: t('chatEmpty') }));
    $('chatList').replaceChildren(...rows);
  },

  row({ id, name, text, me }) {
    const row = document.createElement('li');
    row.classList.toggle('mine', me);
    const body = document.createElement('p');
    const who = document.createElement('strong');
    who.textContent = name;
    body.append(who, ' ' + text);
    row.append(body);
    if (!me) {
      const flag = document.createElement('button');
      flag.type = 'button';
      flag.className = 'chat-flag';
      flag.setAttribute('aria-label', t('chatReport', { name }));
      flag.append(symbol('country'));
      flag.addEventListener('click', () => { this.asking = id; this.draw(); });
      row.append(flag);
    }
    return row;
  },

  question({ id, name }) {
    const row = document.createElement('li');
    row.className = 'chat-ask';
    const text = document.createElement('p');
    text.textContent = t('chatAsk', { name });
    const button = (key, action) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = t(key);
      el.addEventListener('click', action);
      return el;
    };
    row.append(text, button('chatYes', () => this.report(id)), button('chatNo', () => { this.asking = 0; this.draw(); }));
    return row;
  },

  toggle(open) {
    this.open = open;
    this.asking = 0;
    this.drawn = '';
    $('chatPanel').hidden = !open;
    if (open) {
      if (emotes.open) emotes.toggle(false);
      this.render();
      if (stage.touch.matches) $('chatClose').focus({ preventScroll: true }); // sin abrir el teclado hasta que lo pidan
      else $('chatInput').focus({ preventScroll: true });
    } else {
      $('chatInput').blur();
      this.render();
    }
  },

  async request(name, args) {
    const { id } = this;
    try {
      const messages = await online.call(name, { p_id: id, ...args });
      if (this.id !== id || !messages) return false;
      this.messages = messages;
      this.render();
      return true;
    } catch (error) {
      toast(t(['slow_down', 'chat_closed', 'chat_muted'].includes(error.message) ? error.message : 'chatFailed'));
      return false;
    }
  },

  async say(text) {
    if (!text.trim() || this.busy) return false;
    this.busy = true;
    const sent = await this.request('say', { p_text: text });
    this.busy = false;
    if (sent) $('chatList').scrollTop = 0;
    return sent;
  },

  async report(message) {
    this.asking = 0;
    if (await this.request('report_message', { p_message: message })) toast(t('chatReported'));
    else this.draw();
  },

  start() {
    document.querySelectorAll('[data-chat]').forEach((button) => button.addEventListener('click', () => this.toggle(!this.open)));
    $('chatClose').addEventListener('click', () => this.toggle(false));
    $('chatForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const input = $('chatInput');
      const text = input.value;
      input.focus({ preventScroll: true });
      if (await this.say(text) && input.value === text) input.value = '';
    });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && this.open) this.toggle(false); });
  }
};
