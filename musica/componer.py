"""Compone y genera la música de ParchmentBlitz (necesita numpy y ffmpeg).

    python3 musica/componer.py

Todo se sintetiza aquí, sin grabaciones ajenas. «menu» usa la melodía de
Greensleeves (tradicional, siglo XVI); las demás son originales. Las piezas se
escriben en un búfer circular: lo que resuena al final suena al principio, así
que se repiten sin corte.
"""
import os, re, subprocess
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


CHORDS = dict(Am=('A2', 'E3', 'A3', 'C4', 'E4'), G=('G2', 'D3', 'G3', 'B3', 'D4'), E=('E2', 'B2', 'G#3', 'B3', 'E4'),
              C=('C3', 'G3', 'C4', 'E4', 'G4'), F=('F2', 'C3', 'F3', 'A3', 'C4'), D=('D3', 'A3', 'D4', 'A4', 'D4'),
              Dm=('D3', 'A3', 'D4', 'F4', 'A4'))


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
    menu(), shop(), duel(), victory(), defeat()
