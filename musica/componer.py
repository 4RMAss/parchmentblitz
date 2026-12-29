"""Compone y genera la música de ParchmentBlitz (necesita numpy y ffmpeg).

    python3 musica/componer.py                 todas
    python3 musica/componer.py battle duel     solo esas

Todo se sintetiza aquí, sin grabaciones ajenas. «menu» usa la melodía de
Greensleeves (tradicional, siglo XVI); las demás son originales. «salon», «letras»,
«campamento» y «corte» suenan en los menús de Trivia, Pergamino Roto, Conquista y Mi reino. Las piezas se
escriben en un búfer circular: lo que resuena al final suena al principio, así
que se repiten sin corte.
"""
import os, re, subprocess, sys
import numpy as np

SR = 44100
PAD = 4410  # 0,1 s repetidos a cada lado: el juego repite solo lo de en medio
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(1530)
STEPS = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)


def hz(name):
    letter, sharp, octave = re.fullmatch(r'([A-G])(#?)(\d)', name).groups()
    return 440 * 2 ** ((STEPS[letter] + bool(sharp) + 12 * (int(octave) + 1) - 69) / 12)


def lute(f, length, bright=1.0):
    t = np.arange(int(SR * max(length, 1.6))) / SR
    out = np.zeros_like(t)
    for k in range(1, 15):
        fk = f * k * np.sqrt(1 + 0.00012 * k * k)
        if fk > 9000:
            break
        amp = abs(np.sin(np.pi * k * 0.21)) / k ** (1.25 / bright)
        out += amp * np.exp(-t * (1.7 + 0.55 * k + f / 500)) * np.sin(2 * np.pi * fk * t + k)
    out += 0.12 * rng.standard_normal(t.size) * np.exp(-t * 260)  # la uña al pulsar
    return out * np.minimum(1, t / 0.002) * np.minimum(1, (t[-1] - t) / 0.05)


def flute(f, length):
    t = np.arange(int(SR * (length + 0.09))) / SR
    vibrato = 0.0045 * np.clip((t - 0.18) / 0.3, 0, 1) * np.sin(2 * np.pi * 5.1 * t)
    phase = 2 * np.pi * f * np.cumsum(1 + vibrato) / SR
    out = np.sin(phase) + 0.16 * np.sin(2 * phase) + 0.10 * np.sin(3 * phase) + 0.02 * np.sin(4 * phase)
    breath = np.convolve(rng.standard_normal(t.size), np.ones(6) / 6, 'same')
    env = np.minimum(1, t / 0.045) * np.clip((length + 0.09 - t) / 0.09, 0, 1)
    return (out + 0.05 * breath) * env * (0.92 + 0.08 * np.exp(-t * 5))


def viol(f, length, soft=1.0):
    t = np.arange(int(SR * (length + 0.15))) / SR
    vibrato = 0.003 * np.clip((t - 0.2) / 0.4, 0, 1) * np.sin(2 * np.pi * 5.4 * t)
    phase = 2 * np.pi * f * np.cumsum(1 + vibrato) / SR
    out = sum(np.sin(k * phase + k * k) / k * np.exp(-(k * f / (2600 * soft)) ** 2)
              for k in range(1, 22) if k * f < 10000)
    return out * np.minimum(1, t / 0.09) * np.clip((length + 0.15 - t) / 0.15, 0, 1)


def horn(f, length):
    t = np.arange(int(SR * (length + 0.12))) / SR
    env = np.minimum(1, t / 0.03) * np.clip((length + 0.12 - t) / 0.12, 0, 1)
    out = sum(np.sin(2 * np.pi * k * f * t) / k * np.minimum(1, t / (0.012 * k + 0.01)) * np.exp(-k * f / 4200)
              for k in range(1, 16))
    return out * env


def drum(f=78, length=0.5):
    t = np.arange(int(SR * length)) / SR
    body = np.sin(2 * np.pi * (f * t + 5.5 * (1 - np.exp(-t * 28)) / 28 * 8)) * np.exp(-t * 9)
    skin = np.convolve(rng.standard_normal(t.size), np.ones(12) / 12, 'same') * np.exp(-t * 55)
    return body + 0.8 * skin


def jingle(length=0.16):
    t = np.arange(int(SR * length)) / SR
    noise = np.diff(rng.standard_normal(t.size + 1))
    bells = sum(np.sin(2 * np.pi * f * t + f) for f in (5300, 6900, 8200))
    return (0.35 * noise + 0.2 * bells) * np.exp(-t * 26)


def strings(f, length):
    """Varias cuerdas a la vez, con el arco corto y marcado."""
    t = np.arange(int(SR * (length + 0.08))) / SR
    env = np.minimum(1, t / 0.012) * (0.45 + 0.55 * np.exp(-t * 9)) * np.clip((length + 0.08 - t) / 0.08, 0, 1)
    out = 0
    for detune in (0.9965, 1.0, 1.0042):
        phase = 2 * np.pi * f * detune * t
        out = out + sum(np.sin(k * phase + k * k * detune) / k * np.exp(-k * f / 3600) for k in range(1, 20) if k * f < 9000)
    return out * env / 2


def war_drum(length=1.1):
    """Tambor de guerra: un golpe grave con cuerpo que también se oye en un teléfono."""
    t = np.arange(int(SR * length)) / SR
    low = np.sin(2 * np.pi * (56 * t + 3.2 * (1 - np.exp(-t * 22)))) * np.exp(-t * 5)
    mid = np.sin(2 * np.pi * (112 * t + 4.5 * (1 - np.exp(-t * 30)))) * np.exp(-t * 11)
    skin = np.convolve(rng.standard_normal(t.size), np.ones(8) / 8, 'same') * np.exp(-t * 42)
    return 0.5 * low + 1.05 * mid + 1.3 * skin


def bell(f, length):
    """Campanilla de mano."""
    t = np.arange(int(SR * max(length, 2.2))) / SR
    out = sum(amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * fall)
              for ratio, amp, fall in ((1, 1, 1.6), (2.002, .5, 2.6), (2.41, .22, 4), (3.01, .25, 4.5), (4.53, .12, 8)))
    return out * np.minimum(1, t / 0.003) * np.minimum(1, (t[-1] - t) / 0.1)


def snare(length=0.14):
    t = np.arange(int(SR * length)) / SR
    noise = np.diff(np.convolve(rng.standard_normal(t.size + 1), np.ones(3) / 3, 'same'))
    return (0.9 * noise + 0.5 * np.sin(2 * np.pi * 190 * t)) * np.exp(-t * 30)


class Piece:
    def __init__(self, seconds, loop=True):
        self.loop = loop
        self.n = int(SR * seconds)
        self.dry = np.zeros((2, self.n))

    def add(self, at, sound, volume=1.0, pan=0.0):
        index = int(at * SR) + np.arange(sound.size)
        if self.loop:
            index %= self.n
        else:
            index = index[index < self.n]
            sound = sound[:index.size]
        angle = (pan + 1) * np.pi / 4
        for side, gain in enumerate((np.cos(angle), np.sin(angle))):
            np.add.at(self.dry[side], index, sound * volume * gain)

    def melody(self, notes, unit, voice, volume, start=0.0, pan=0.0, swing=0.0):
        """notes: «A4:2 B4 -:1»; la duración se cuenta en unidades (1 si falta)."""
        at = start
        for item in notes.replace('|', ' ').split():
            name, _, beats = item.partition(':')
            length = float(beats or 1) * unit
            if name != '-':
                human = rng.normal(0, 0.004)
                self.add(max(0, at + human) if not self.loop else at + human, voice(hz(name), length * 0.95),
                         volume * rng.uniform(0.88, 1.06), pan)
            at += length
        return at

    def save(self, name, room=0.28, decay=1.5, level=-19.0, rate='72k'):
        # Sala de piedra: ruido que se apaga, aplicado de forma circular
        m = min(self.n, int(SR * decay))
        t = np.arange(m) / SR
        wet = np.zeros_like(self.dry)
        for side in range(2):
            echo = rng.standard_normal(m) * np.exp(-t * 6.9 / decay)
            echo = np.convolve(echo, np.ones(9) / 9, 'same')
            echo[: int(0.012 * SR)] = 0
            echo /= np.sqrt((echo ** 2).sum())
            wet[side] = np.fft.irfft(np.fft.rfft(self.dry[side]) * np.fft.rfft(echo, self.n), self.n)
        out = self.dry + room * wet
        spectrum = np.fft.rfft(out)
        f = np.fft.rfftfreq(self.n, 1 / SR)
        out = np.fft.irfft(spectrum * (f ** 4 / (f ** 4 + 45.0 ** 4)) / (1 + (f / 9500) ** 4), self.n)
        out *= 10 ** (level / 20) / np.sqrt((out ** 2).mean())
        out = np.tanh(out * 1.15) / 1.15
        if self.loop:
            out = np.concatenate([out[:, -PAD:], out, out[:, :PAD]], axis=1)
        raw = (np.clip(out, -1, 1).T * 32767).astype('<i2').tobytes()
        path = os.path.join(HERE, name + '.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-',
                        '-map_metadata', '-1', '-b:a', rate, path], input=raw, check=True)
        print(f'{name}: {self.n / SR:.3f} s, pico {np.abs(out).max():.2f}, {os.path.getsize(path) // 1024} KB')


CHORDS = dict(A=('A2', 'E3', 'A3', 'C#4', 'E4'), Am=('A2', 'E3', 'A3', 'C4', 'E4'), G=('G2', 'D3', 'G3', 'B3', 'D4'), E=('E2', 'B2', 'G#3', 'B3', 'E4'),
              C=('C3', 'G3', 'C4', 'E4', 'G4'), F=('F2', 'C3', 'F3', 'A3', 'C4'), D=('D3', 'A3', 'D4', 'A4', 'D4'),
              Dm=('D3', 'A3', 'D4', 'F4', 'A4'), Df=('D3', 'A3', 'D4', 'F#4', 'A4'),
              Em=('E2', 'B2', 'E3', 'G3', 'B3'), Bm=('B2', 'F#3', 'B3', 'D4', 'F#4'))


def menu():
    e = 0.31  # corchea
    verse = ('C5:2 D5 E5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:2 A4 A4:1.5 G#4:.5 A4 | B4:2 G#4 E4:2 A4 |'
             'C5:2 D5 E5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 | A4:6 |')
    chorus = ('G5:3 G5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:2 A4 A4:1.5 G#4:.5 A4 | B4:2 G#4 E4:3 |'
              'G5:3 G5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 | A4:5 A4 |')
    harmony = 'Am Am G G Am Am E E Am Am G G Am E Am Am C C G G Am Am E E C C G G Am E Am Am'.split()
    p = Piece(32 * 6 * e)
    half = 16 * 6 * e
    p.melody(verse + chorus, e, lambda f, d: lute(f, d + 0.8, 1.15), 0.62, 0, 0.12)
    p.melody(verse + chorus, e, flute, 0.24, half, 0.15)
    p.melody(chorus, e, viol, 0.045, half + 8 * 6 * e, -0.35)
    for turn in range(2):
        for i, chord in enumerate(harmony):
            notes = CHORDS[chord]
            at = turn * half + i * 3 * e
            for j, k in enumerate((0, 2, 3) if i % 2 == 0 else (1, 3, 4)):
                p.add(at + j * e + rng.normal(0, 0.005), lute(hz(notes[k]), 1.6, 0.85), 0.42 if j == 0 else 0.26, -0.3)
            if turn:
                p.add(at, viol(hz(notes[0]), 3 * e, 0.4), 0.05, 0.3)
    p.save('menu', room=0.34, decay=1.9)


def halls():
    """Menú de Trivia: una danza alegre de salón."""
    e = 0.25
    a = ('A4:2 C5 D5 E5:2 D5 C5 | B4:2 G4 A4 B4:2 D5:2 | C5:2 A4 B4 C5 D5 E5:2 | D5:2 B4:2 G4:4 |'
         'A4:2 C5 D5 E5:2 G5:2 | F#5:2 E5 D5 E5:4 | C5 D5 E5:2 D5 C5 B4:2 | A4:6 -:2 |')
    b = ('E5:2 G5 F#5 E5:2 D5:2 | E5:2 C5:2 A4:4 | D5:2 F#5 E5 D5:2 C5:2 | D5:2 B4:2 G4:4 |'
         'E5:2 G5 F#5 E5:2 D5:2 | C5:2 D5 E5 F#5:2 G5:2 | E5 D5 C5:2 B4:2 G4:2 | A4:6 -:2 |')
    chords = 'Am Am G G Am C G G Am C Df Am C G Am Am'.split(), 'C G Am Am Df Df G G C G Am Df C G Am Am'.split()
    p = Piece(24 * 8 * e)
    block = 8 * 8 * e
    for turn, (tune, part) in enumerate(((a, 0), (b, 1), (a, 0))):
        at = turn * block
        if turn != 1:
            p.melody(tune, e, lambda f, d: lute(f, d + 0.5, 1.25), 0.58 if turn == 0 else 0.36, at, 0.15)
        if turn:
            p.melody(tune, e, flute, 0.19, at, 0.2)
        if turn == 2:
            p.melody(b, e, lambda f, d: viol(f / 2, d, 0.7), 0.04, at, -0.35)
        for i, chord in enumerate(chords[part]):
            here = at + i * 4 * e
            notes = CHORDS[chord]
            p.add(here, lute(hz(notes[0]), 1.3, 0.8), 0.5, -0.25)
            for j, k in ((1, 2), (2, 3), (3, 4)):
                p.add(here + j * e + rng.normal(0, 0.004), lute(hz(notes[k]), 0.8, 0.9), 0.2, -0.3)
            p.add(here, drum(92, 0.35), 0.32 if i % 2 == 0 else 0.2)
            p.add(here + 3 * e, drum(118, 0.25), 0.14)
            for j in (2, 3) if turn else (2,):
                p.add(here + j * e, jingle(0.12), 0.085 if j == 2 else 0.05, 0.35)
    p.save('salon', room=0.24, decay=1.1)


def scriptorium():
    """Menú de Pergamino Roto: campanillas y laúd, como entre libros."""
    e = 0.3
    tune = ('E5:3 F#5 G5:2 | F#5:4 D5:2 | E5:3 D5 B4:2 | C5:4 -:2 | A4:3 B4 C5:2 | B4:4 G4:2 | A4:3 G4 F#4:2 | B4:6 |'
            'E5:3 F#5 G5:2 | A5:4 F#5:2 | G5:3 F#5 E5:2 | D5:4 B4:2 | C5:3 B4 A4:2 | B4:3 A4 G4:2 | F#4:3 G4 A4 F#4 | E4:6 |')
    chords = 'Em Df Em C Am G Df Bm Em Df Em G Am Em Bm Em'.split()
    p = Piece(32 * 6 * e)
    half = 16 * 6 * e
    p.melody(tune, e, bell, 0.2, 0, 0.2)
    p.melody(tune, e, flute, 0.17, half, 0.15)
    p.melody(tune, e, lambda f, d: viol(f / 2, d, 0.6), 0.05, half, -0.35)
    for turn in range(2):
        for i, chord in enumerate(chords):
            here = turn * half + i * 6 * e
            notes = CHORDS[chord]
            for j, k in enumerate((0, 2, 3, 4, 3, 2)):
                p.add(here + j * e + rng.normal(0, 0.005), lute(hz(notes[k]), 1.7, 0.8), 0.42 if j == 0 else 0.24, -0.25)
            p.add(here, viol(hz(notes[0]) * (1 if notes[0][-1] == '3' else 2), 6 * e, 0.35), 0.045, 0.35)
            if turn and i % 2:
                p.add(here + 4 * e, bell(hz(notes[2]) * 4, 2.2), 0.045, 0.45)
            if i % 8 == 0:
                p.add(here, bell(hz('E4'), 3), 0.09, -0.4)
    p.save('letras', room=0.4, decay=2.0, level=-20)


def fair():
    """Los minijuegos: una tarantela de feria, con flauta y laúd."""
    e = 0.17  # corchea de 6/8
    a = ('D5 F#5 A5 A5 F#5 D5 | E5 G5 B5 A5:3 | D5 F#5 A5 G5 E5 C#5 | D5:3 A4:3 |'
         'B4 D5 G5 F#5 E5 D5 | C#5 E5 A5 G5:3 | F#5 A5 F#5 E5 D5 C#5 | D5:4 -:2 |')
    b = ('B4 B4 C#5 D5:3 | A4 B4 C#5 D5 E5 F#5 | G5 F#5 E5 D5 C#5 B4 | A4:3 E5:3 |'
         'B4 B4 C#5 D5:3 | F#5 E5 D5 G5:3 | F#5 D5 E5 C#5 A4 C#5 | D5:4 -:2 |')
    chords = 'Df G Df Df G A Df Df'.split(), 'Bm Df G A Bm G A Df'.split()
    p = Piece(48 * 6 * e)
    block = 8 * 6 * e
    for turn, (tune, part) in enumerate(((a, 0), (a, 0), (b, 1), (b, 1), (a, 0), (a, 0))):
        at = turn * block
        if turn in (0, 2, 5):
            p.melody(tune, e, lambda f, d: lute(f, d + 0.4, 1.3), 0.5, at, 0.15)
        if turn in (1, 3, 4, 5):
            p.melody(tune, e, flute, 0.2, at, 0.25)
        if turn in (3, 5):
            p.melody(tune, e, lambda f, d: viol(f / 2, d, 0.7), 0.045, at, -0.35)
        for i, chord in enumerate(chords[part]):
            here = at + i * 6 * e
            notes = CHORDS[chord]
            for k, beat in enumerate((0, 3)):
                p.add(here + beat * e, lute(hz(notes[k]), 0.9, 0.8), 0.46, -0.25)
                p.add(here + beat * e, drum(96 if k == 0 else 120, 0.28), 0.3 if k == 0 else 0.18)
                for j in (1, 2):
                    p.add(here + (beat + j) * e + rng.normal(0, 0.003), lute(hz(notes[2 + j]), 0.5, 0.95), 0.15, -0.3)
            if turn:
                for j in range(6):
                    p.add(here + j * e, jingle(0.1), 0.08 if j % 3 == 0 else 0.04, 0.4)
    p.save('feria', room=0.22, decay=0.9, level=-20)


def pick(high=1.0):
    """Un pico contra la roca, a lo lejos."""
    t = np.arange(int(SR * 0.6)) / SR
    ring = sum(amp * np.sin(2 * np.pi * f * high * t + f) * np.exp(-t * fall) for f, amp, fall in ((1870, 1, 16), (2930, .7, 21), (4410, .45, 27), (6120, .25, 34)))
    return ring + 0.9 * rng.standard_normal(t.size) * np.exp(-t * 210) + 0.8 * np.sin(2 * np.pi * 150 * t) * np.exp(-t * 34)


def mine():
    """La Mina de plata: un canto de trabajo lento, con picos y el eco del túnel."""
    e = 0.4
    bar = 8 * e
    tune = ('E4:3 G4 F#4:2 E4:2 | B3:2 E4:2 E4:4 | G4:3 A4 B4:2 A4:2 | F#4:4 D4:4 |'
            'E4:3 G4 F#4:2 E4:2 | C4:2 E4:2 A4:4 | G4:2 F#4 E4 D#4:2 F#4:2 | E4:6 -:2 |')
    chords = 'Em Em G Df Em Am Bm Em'.split()
    p = Piece(16 * bar)
    half = 8 * bar
    p.melody(tune, e, lambda f, d: lute(f, d + 0.9, 1.0), 0.5, 0, 0.15)
    p.melody(tune, e, lambda f, d: horn(f / 2, d), 0.13, half, -0.15)
    p.melody(tune, e, flute, 0.12, half, 0.3)
    for turn in range(2):
        for i, chord in enumerate(chords):
            here = turn * half + i * bar
            notes = CHORDS[chord]
            root = hz(notes[0]) * (1 if notes[0][-1] == '2' else 0.5)
            p.add(here, viol(root * 2, bar * 1.02, 0.3), 0.075, -0.3)
            p.add(here, viol(root * 3, bar * 1.02, 0.25), 0.035, 0.35)
            for j, k in enumerate((0, 2, 3, 2, 4, 3, 2, 3)):
                p.add(here + j * e + rng.normal(0, 0.005), lute(hz(notes[k]), 1.8, 0.7), 0.34 if j == 0 else 0.17, -0.25)
            for j, volume in ((0, 0.4), (4, 0.26)):
                p.add(here + j * e, drum(64, 0.6), volume)
            for j, pan, high in ((2, 0.55, 1.0), (6, -0.5, 0.9)) if i % 4 != 3 else ((2, 0.55, 1.0), (5, -0.5, 0.9), (6, -0.5, 0.94)):
                p.add(here + j * e, pick(high), 0.055, pan)
    p.save('mina', room=0.5, decay=2.7, level=-20)


def shop():
    e = 0.195
    a = 'D5 B4 G4 G4 A4 B4 | C5 B4 A4 D5:3 | D5 E5 F5 E5 D5 C5 | B4 C5 A4 G4:3 |'
    b = 'G5:2 F5 E5:2 D5 | F5 E5 D5 C5:3 | E5 D5 C5 B4 A4 G4 | A4 B4 A4 G4:3 |'
    bass = 'G G Am D F C G G'.split(), 'C C F C C G D G'.split()
    p = Piece(32 * 6 * e)
    block = 4 * 6 * e
    for turn in range(2):
        for part, tune in enumerate((a, a, b, b)):
            at = (turn * 4 + part) * block
            if turn == 0:
                p.melody(tune, e, lambda f, d: lute(f, d + 0.4, 1.3), 0.6, at, 0.15)
            else:
                p.melody(tune, e, flute, 0.23, at, 0.15)
                p.melody(tune, e, lambda f, d: lute(f / 2, d + 0.4, 1.0), 0.3, at, -0.1)
            for i, chord in enumerate(bass[part // 2]):
                notes = CHORDS[chord]
                p.add(at + i * 3 * e, lute(hz(notes[0]), 1.2, 0.8), 0.5, -0.25)
                for k in (2, 3):
                    p.add(at + (i * 3 + 2) * e + k * 0.006, lute(hz(notes[k]), 0.8, 0.9), 0.2, -0.3)
                p.add(at + i * 3 * e, drum(92, 0.35), 0.30 if i % 2 == 0 else 0.17)
                p.add(at + (i * 3 + 2) * e, jingle(), 0.10, 0.35)
                if i % 2:
                    p.add(at + (i * 3 + 1) * e, jingle(0.1), 0.05, 0.35)
    p.save('tienda', room=0.2, decay=0.9)


def duel():
    e = 0.235
    roots = 'Dm Dm C C Dm Dm Am Am Dm Dm C C Am C Dm Dm'.split()  # medio compás cada uno
    run = dict(Dm='D3 A3 D4 A3', C='C3 G3 C4 G3', Am='A2 E3 A3 E3')
    calm = 'D4:4 F4:2 E4:2 | E4:4 C4:4 | D4:4 A4:2 G4:2 | E4:6 C4:2 | F4:4 E4:2 D4:2 | E4:2 G4:2 E4:2 C4:2 | A3:4 C4:4 | D4:8 |'
    high = 'D5:3 E5 F5:2 E5 D5 | E5:3 D5 C5:4 | D5:3 E5 F5:2 G5:2 | A5:4 E5:4 | F5:3 E5 D5:2 A4:2 | C5:3 D5 E5:4 | C5:2 A4:2 G4:2 E4:2 | D4:8 |'
    p = Piece(24 * 8 * e)
    turn = 8 * 8 * e
    p.melody(calm, e, lambda f, d: viol(f, d, 0.8), 0.085, turn, 0.2)
    p.melody(high, e, flute, 0.17, 2 * turn, 0.2)
    for r in range(3):
        for i, chord in enumerate(roots):
            at = r * turn + i * 4 * e
            for j, name in enumerate(run[chord].split()):
                p.add(at + j * e, lute(hz(name), 0.7, 1.0), 0.5 if j == 0 else 0.33, -0.2)
            p.add(at, drum(66, 0.6), 0.52)
            p.add(at + 3 * e, drum(98, 0.3), 0.24)
            if i % 2:
                p.add(at + 2 * e, drum(98, 0.3), 0.2)
            if r:
                p.add(at + 2 * e, jingle(0.12), 0.07, 0.4)
        p.add(r * turn, viol(hz('D2') * 2, turn - 0.2, 0.35), 0.05, -0.4)
    p.save('duelo', room=0.24, decay=1.2)


# Tema de guerra, en re menor: lo comparten «batalla» y «pergamino»
WAR = ('D4:3 A4:3 G4 F4 | E4:3 F4 D4:4 | F4:3 A#4:3 A4 G4 | G4:3 E4 C4:4 |'
       'D4:3 A4:3 A4 A#4 | A#4:3 A4 G4:4 | A4:2 G4:2 F4:2 E4:2 | D4:6 -:2 |')
WAR_BASS = 'D D A# C D G A D'.split()
WAR_THIRDS = dict(D='F', C='E', G='A#', A='C#')
WAR_THIRDS['A#'] = 'D'
WAR_FIFTHS = {'D': 'A', 'C': 'G', 'G': 'D', 'A': 'E', 'A#': 'F'}
REPLY = ('F5:4 D5:4 | E5:3 F5 G5:4 | F5:3 E5 D5:4 | A4:4 D5:4 |'
         'F5:4 G5:2 F5:2 | E5:3 D5 C5:4 | C#5:4 E5:4 | A4:6 -:2 |')
REPLY_BASS = 'A# C D D A# C A A'.split()


def octave(tune, by):
    return re.sub(r'([A-G]#?)(\d)', lambda m: m[1] + str(int(m[2]) + by), tune)


def battle():
    e = 0.208
    bar = 8 * e
    parts = [(['D'] * 4, 0), (WAR_BASS, 1), (REPLY_BASS, 2), (WAR_BASS, 3)]
    p = Piece(28 * bar)
    at = 0
    for bass, force in parts:
        for i, root in enumerate(bass):
            here = at + i * bar
            fifth = WAR_FIFTHS[root]
            low, high = root + '3', root + '4'
            for j, name in enumerate((low, low, high, low, low, fifth + '3', high, fifth + '3')):
                p.add(here + j * e, strings(hz(name), 0.8 * e), 0.23 if j in (0, 3, 6) else 0.15, -0.25)
                if j in (0, 4):
                    p.add(here + j * e, strings(hz(name) / 2, 1.6 * e), 0.15, 0.2)
            if force:
                for name, pan in ((root + '3', -0.4), (WAR_THIRDS[root] + '4', 0.4), (fifth + '3', 0.1)):
                    p.add(here, horn(hz(name), bar * 0.94), 0.045, pan)
            for j, volume in ((0, .62), (3, .40), (4, .30), (6, .46)):
                p.add(here + j * e, war_drum(), volume * (0.8 if not force else 1))
            if force != 2:
                for j in ((2, 5, 7) if force < 3 else (1, 2, 5, 6, 7, 7.5)):
                    p.add(here + j * e, snare(), 0.13 if j in (2, 5) else 0.08, 0.3)
            if i % 4 == 3:  # redoble que lleva a la frase siguiente
                for j in range(8):
                    p.add(here + (4 + j / 2) * e, snare(0.1), 0.05 + 0.014 * j, 0.3)
        if force in (1, 3):
            p.melody(WAR, e, horn, 0.165, at, 0.12)
        if force == 2:
            p.melody(REPLY, e, lambda f, d: viol(f, d, 1.3), 0.15, at, 0.2)
            p.melody(octave(REPLY, -1), e, horn, 0.08, at, -0.2)
        if force == 3:
            p.melody(octave(WAR, 1), e, lambda f, d: viol(f, d, 1.3), 0.13, at, -0.2)
        at += len(bass) * bar
    p.save('batalla', room=0.30, decay=1.7, level=-18.5)


def camp():
    """Menú de Conquista: el campamento antes de la batalla, con el mismo tema de guerra más lento."""
    e = 0.28
    bar = 8 * e
    call = ('D4:3 D4 A4:4 | G4:2 F4:2 E4:2 D4:2 | C4:3 C4 G4:4 | F4:2 E4:2 D4:4 |'
            'F4:3 F4 A#4:4 | A4:2 G4:2 F4:2 D4:2 | E4:3 F4 G4:2 E4:2 | D4:6 -:2 |')
    p = Piece(24 * bar)
    at = 0
    for bass, force in (('D D C D A# D C D'.split(), 0), (WAR_BASS, 1), (WAR_BASS, 2)):
        for i, root in enumerate(bass):
            here = at + i * bar
            fifth = WAR_FIFTHS[root]
            for name, pan in ((root + '3', 0.35), (fifth + '3', -0.35)):
                p.add(here, viol(hz(name) / (1 if root in 'CD' else 2), bar, 0.4), 0.06, pan)
            for j, volume in ((0, .56), (3, .22), (4, .40), (7, .18)):  # el paso de la tropa
                p.add(here + j * e, war_drum(), volume)
            for j, volume in ((2, .05), (6, .06), (6.5, .035)) if force else ((6, .04),):
                p.add(here + j * e, snare(), volume, 0.3)
            if force == 2:
                for j, k in enumerate((root + '3', fifth + '3', root + '4', WAR_THIRDS[root] + '4')):
                    p.add(here + 2 * j * e, lute(hz(k), 1.2, 0.95), 0.3, -0.2)
            if i % 4 == 3:
                for j in range(4):
                    p.add(here + (6 + j / 2) * e, snare(0.1), 0.03 + 0.012 * j, 0.3)
        if force == 0:
            p.melody(call, e, horn, 0.12, at, 0.15)
        elif force == 1:
            p.melody(WAR, e, lambda f, d: viol(f, d, 0.9), 0.12, at, -0.15)
        else:
            p.melody(octave(WAR, 1), e, flute, 0.15, at, 0.2)
            p.melody(WAR, e, horn, 0.06, at, -0.2)
        at += 8 * bar
    p.save('campamento', room=0.36, decay=1.9)


def court():
    """Menú de Mi reino: una pavana, la danza lenta de la corte."""
    e = 51.2 / (24 * 8)
    a = ('G4:4 C5:3 D5 | E5:4 D5:3 C5 | D5:4 B4:2 G4:2 | C5:6 -:2 |'
         'E5:4 F5:3 E5 | D5:4 C5:2 B4:2 | A4:3 B4 C5:2 A4:2 | G4:6 -:2 |')
    b = ('E5:4 G5:3 F5 | E5:4 D5:3 C5 | F5:3 E5 D5:4 | E5:6 -:2 |'
         'A5:4 G5:3 F5 | E5:4 D5:2 E5:2 | D5:3 C5 B4:2 D5:2 | C5:6 -:2 |')
    chords = 'C C C G G G C C C F G G F F G G'.split(), 'C C Am G F G C C F C C G G G C C'.split()
    p = Piece(24 * 8 * e)
    block = 8 * 8 * e
    for turn, (tune, part) in enumerate(((a, 0), (b, 1), (a, 0))):
        at = turn * block
        if turn == 0:
            p.melody(tune, e, lambda f, d: viol(f, d, 0.9), 0.1, at, 0.15)
        elif turn == 1:
            p.melody(tune, e, flute, 0.2, at, 0.2)
        else:
            p.melody(tune, e, horn, 0.11, at, 0.1)
            p.melody(octave(tune, 1), e, flute, 0.07, at, 0.3)
        for i, chord in enumerate(chords[part]):
            here = at + i * 4 * e
            notes = CHORDS[chord]
            for j, k in enumerate((0, 2, 3, 2)):
                p.add(here + j * e + rng.normal(0, 0.005), lute(hz(notes[k]), 1.3, 0.95), 0.44 if j == 0 else 0.26, -0.25)
            if turn:
                for k, pan in ((1, -0.4), (2, 0.4)):
                    p.add(here, viol(hz(notes[k]), 4 * e, 0.4), 0.03, pan)
            if i % 2 == 0:  # larga, corta, corta
                p.add(here, drum(74, 0.6), 0.4)
            else:
                p.add(here, drum(96, 0.35), 0.24)
                p.add(here + 2 * e, drum(96, 0.35), 0.2)
                p.add(here + 2 * e, jingle(0.14), 0.05, 0.35)
    p.save('corte', room=0.34, decay=1.8)


def road():
    """Modo historia: una marcha tranquila de camino. La flauta la canta sola, luego se suman el laúd, el tambor y la viola."""
    e = 0.27
    a = ('D4:2 A4:2 G4 A4 | C5:2 A4 G4 A4:2 | F4:2 G4 A4 G4 E4 | D4:4 -:2 |'
         'D4:2 A4:2 G4 A4 | C5:2 D5 C5 A4:2 | G4 A4 C5 A4 G4 E4 | D4:4 -:2 |')
    b = ('F5:2 E5 D5 C5:2 | D5:2 C5 A4 G4:2 | A4:2 C5:2 D5 E5 | D5:4 -:2 |'
         'F5:2 E5 D5 C5:2 | D5 E5 D5 C5 A4:2 | G4 A4 C5 A4 G4 E4 | D4:4 -:2 |')
    chords = 'Dm Am F Dm Dm C C Dm'.split(), 'F G Am Dm F Dm C Dm'.split()
    p = Piece(32 * 6 * e)
    block = 8 * 6 * e
    for turn, (tune, part) in enumerate(((a, 0), (a, 0), (b, 1), (a, 0))):
        at = turn * block
        p.melody(tune, e, flute, 0.2 if turn != 2 else 0.17, at, 0.15)
        if turn in (1, 3):
            p.melody(tune, e, lambda f, d: lute(f, d + 0.6, 1.1), 0.36, at, -0.3)
        if turn >= 2:
            p.melody(a if turn == 2 else b, e, lambda f, d: viol(f / 2, d, 0.6), 0.035, at, -0.4)
        for i, chord in enumerate(chords[part]):
            here = at + i * 6 * e
            notes = CHORDS[chord]
            for j, k in ((0, 0), (1, 2), (2, 3), (3, 1), (4, 3), (5, 2)): # arpegio
                p.add(here + j * e + rng.normal(0, 0.004), lute(hz(notes[k % len(notes)]), 1.1, 0.75), 0.42 if j == 0 else 0.2, -0.25)
            if turn:
                p.add(here, drum(74, 0.5), 0.34)
                p.add(here + 3 * e, drum(74, 0.4), 0.2)
                p.add(here + 5 * e, drum(104, 0.25), 0.12)
            if turn >= 2:
                p.add(here + 3 * e, jingle(0.14), 0.06, 0.35)
    p.save('camino', room=0.3, decay=1.3)


def torn_scroll():
    e = 0.25
    bar = 8 * e
    parts = [(WAR_BASS, 0), (REPLY_BASS, 1), (WAR_BASS, 2)]
    p = Piece(24 * bar)
    at = 0
    for bass, force in parts:
        for i, root in enumerate(bass):
            here = at + i * bar
            notes = root + '3', WAR_FIFTHS[root] + '3', root + '4', WAR_THIRDS[root] + '4'
            for j, k in enumerate((0, 1, 2, 3, 2, 1, 2, 1)):
                p.add(here + j * e + rng.normal(0, 0.004), lute(hz(notes[k]), 1.0, 0.95), 0.40 if j == 0 else 0.24, -0.25)
            p.add(here, viol(hz(root + '3') / (1 if root in 'CD' else 2) , bar, 0.4), 0.055, 0.35)
            for j, volume in ((0, .34), (1, .16), (4, .26), (5, .12)):  # late como un corazón
                p.add(here + j * e, war_drum(0.8), volume)
            if force:
                p.add(here + 6 * e, drum(98, 0.3), 0.16)
            if force == 2:
                p.add(here + 3 * e, snare(0.1), 0.05, 0.35)
                p.add(here + 7 * e, snare(0.1), 0.07, 0.35)
        if force == 0:
            p.melody(WAR, e, lambda f, d: viol(f, d, 0.8), 0.085, at, 0.15)
        elif force == 1:
            p.melody(REPLY, e, flute, 0.15, at, 0.2)
        else:
            p.melody(octave(WAR, 1), e, flute, 0.13, at, 0.2)
            p.melody(WAR, e, horn, 0.045, at, -0.2)
        at += len(bass) * bar
    p.save('pergamino', room=0.32, decay=1.7, level=-19)


def victory():
    p = Piece(5.2, loop=False)
    tunes = ('G4:1 G4:.5 G4:.5 C5:2 G4:1 C5:1 E5:6', 'E4:1 E4:.5 E4:.5 G4:2 E4:1 G4:1 C5:6', 'C4:1 C4:.5 C4:.5 E4:2 C4:1 E4:1 G4:6')
    for tune, pan, volume in zip(tunes, (0, -0.35, 0.35), (0.2, 0.13, 0.13)):
        p.melody(tune, 0.24, horn, volume, 0.02, pan)
    for at, volume in ((0, .5), (2, .5), (4, .3), (5, .3), (6, .7), (6.5, .25), (7, .3), (7.5, .35), (8, .6)):
        p.add(0.02 + at * 0.24, drum(70, 0.7), volume)
    p.save('victoria', room=0.32, decay=1.4, level=-17)


def defeat():
    p = Piece(5.4, loop=False)
    tunes = ('A4:1.5 G4:.5 F4:1 E4:2 F4:.5 E4:.5 D4:5', 'F4:1.5 D4:.5 D4:1 C#4:2 D4:.5 C#4:.5 A3:5', 'D3:2 A#2:1 A2:3 D3:5')
    for tune, pan, volume in zip(tunes, (0, -0.35, 0.35), (0.17, 0.11, 0.13)):
        p.melody(tune, 0.33, horn, volume, 0.02, pan)
    for at, volume in ((0, .5), (3, .4), (6, .65), (6.75, .3)):
        p.add(0.02 + at * 0.33, drum(58, 0.9), volume)
    p.save('derrota', room=0.4, decay=1.8, level=-18)


if __name__ == '__main__':
    for piece in (menu, halls, scriptorium, camp, court, road, fair, mine, shop, duel, battle, torn_scroll, victory, defeat):
        if len(sys.argv) == 1 or piece.__name__ in sys.argv[1:]:
            piece()
