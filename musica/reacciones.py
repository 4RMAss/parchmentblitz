"""Genera las voces de las reacciones (necesita numpy, scipy y ffmpeg).

    python3 musica/reacciones.py [nombre…]

Todo se sintetiza aquí, sin grabaciones ajenas: una fuente que imita las cuerdas
vocales pasa por los formantes de la boca (la risa del rey, el llanto…), y el
soplo, los chasquidos y los golpes son ruido filtrado.
"""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, lfilter, resample_poly, sosfilt

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'reacciones')
rng = np.random.default_rng(7)
VOWELS = dict(a=(760, 1220, 2550), e=(480, 1850, 2550), i=(310, 2250, 3000), o=(480, 860, 2450), u=(330, 720, 2350),
              m=(260, 1050, 2150), ae=(690, 1650, 2450), r=(420, 1250, 1650))


def curve(points, n):
    """[(segundo, valor), …] → una muestra por instante."""
    at, value = zip(*points)
    return np.interp(np.arange(n) / SR, at, value)


def noise(n):
    return rng.standard_normal(n)


def wander(n, rate):
    """Ruido lento, para que nada suene a máquina."""
    steps = int(n / SR * rate) + 3
    return np.interp(np.arange(n) / SR * rate, np.arange(steps), rng.standard_normal(steps))


def band(x, low, high, order=2):
    return sosfilt(butter(order, [low, high], 'band', fs=SR, output='sos'), x)


def glottis(f0, opening=0.62, jitter=0.012, rough=0.0):
    """Derivada del flujo de aire entre las cuerdas vocales, ciclo a ciclo."""
    over = 4
    f0 = f0 * (1 + jitter * wander(f0.size, 45) + 0.6 * jitter * wander(f0.size, 9))
    phase = np.cumsum(np.repeat(f0, over)) / (SR * over)
    cycle = phase.astype(int)
    p = phase - cycle
    close = opening + 0.16
    flow = np.where(p < opening, 0.5 * (1 - np.cos(np.pi * p / opening)),
                    np.where(p < close, np.cos(np.pi * (p - opening) / (2 * 0.16)), 0))
    strength = 1 + rng.standard_normal(cycle[-1] + 1) * (0.05 + 0.3 * rough)
    strength[1::2] *= 1 - 0.75 * rough  # un ciclo sí y otro no: voz rasgada
    wave = np.diff(flow * strength[cycle], prepend=0) * over
    return resample_poly(wave, 1, over)[: f0.size] * SR / 9000


def mouth(x, vowels, size=1.0, wide=1.0, bright=0.9):
    """Formantes que cambian con el tiempo. size > 1: boca pequeña (voz aguda)."""
    n, block = x.size, 64
    names = [(at, VOWELS[v] if isinstance(v, str) else v) for at, v in vowels]
    tracks = [curve([(at, f[k] * size) for at, f in names], n) for k in range(3)]
    tracks += [np.full(n, 3500 * size), np.full(n, 4500 * size)]
    for track, width in zip(tracks, (85, 110, 160, 240, 320)):
        if track[0] > SR * 0.45:
            continue
        state, y = np.zeros(2), np.empty(n)
        radius = np.exp(-np.pi * width * wide / SR)
        for i in range(0, n, block):
            c = -radius * radius
            b = 2 * radius * np.cos(2 * np.pi * track[i] / SR)
            y[i:i + block], state = lfilter([1 - b - c], [1, -b, -c], x[i:i + block], zi=state)
        x = y
    return lfilter([1, -bright], [1], x)  # los labios radian más los agudos


def voice(f0, loud, breath, vowels, size=1.0, rough=0.0, opening=0.62, jitter=0.012, wide=1.0, bright=0.9, air=0.055):
    n = f0.size
    source = glottis(f0, opening, jitter, rough) * loud + air * noise(n) * (breath + 0.25 * loud)
    return mouth(source, vowels, size, wide, bright)


def laugh(pitch, rate, vowel, size=1.0, start=0.02, voiced=0.12, air=0.07, rough=0.0, fade=0.7, tail=0.25, breath=0.055, **more):
    """pitch: el tono de cada «ja»."""
    count = len(pitch)
    at, starts = start, []
    for k in range(count):
        starts.append(at)
        at += (1 + 0.035 * k) / rate * rng.uniform(0.96, 1.04)
    n = int(SR * (at + tail))
    t = np.arange(n) / SR
    f0, loud, puff = np.full(n, float(pitch[0])), np.zeros(n), np.zeros(n)
    for k, begin in enumerate(starts):
        level = 1 - (1 - fade) * k / count
        x = (t - begin - air) / voiced
        inside = (x > -0.15) & (x < 1.25)
        loud += level * np.where(inside, np.clip((x + 0.15) / 0.22, 0, 1) * np.clip((1.25 - x) / 0.6, 0, 1), 0) ** 1.4
        f0[(t >= begin)] = pitch[k]
        f0 *= np.where((x > -0.6) & (x < 1.6), 1.07 - 0.17 * np.clip(x, 0, 1), 1)
        h = (t - begin) / (air + 0.02)
        puff += level * np.where((h > 0) & (h < 1), np.sin(np.pi * np.clip(h, 0, 1)) ** 0.7, 0)
        after = (t - begin - air - voiced) / 0.09
        puff += 0.35 * level * np.where((after > 0) & (after < 1), 1 - after, 0)
    return voice(np.convolve(f0, np.ones(400) / 400, 'same') + 1, loud, puff * 1.5, [(0, vowel), (n / SR, vowel)], size, rough, air=breath, **more)


def put(track, at, sound, volume=1.0):
    i = int(at * SR)
    end = min(track.size, i + sound.size)
    track[i:end] += sound[: end - i] * volume
    return track


def level(x, value=1.0):
    return x * value / (np.abs(x).max() + 1e-9)


def bell(f, length, volume=1.0):
    t = np.arange(int(SR * length)) / SR
    return volume * sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (4 + 3 * k))
                        for k, a in ((1, 1), (2.76, 0.45), (5.4, 0.2)) if f * k < 16000) * np.minimum(1, t / 0.002)


# ---------- Las reacciones ----------
def king():
    """Carcajada de barriga."""
    ha = (271, 309, 347, 323, 300, 276, 252, 228)
    return laugh(ha, 5.48, 'a', 0.95, voiced=0.143, air=0.101, fade=0.9, opening=0.687, jitter=0.06, wide=1.247, bright=0.826, breath=0.075)


def scroll_laugh():
    """Risita aguda y rápida."""
    ha = (458, 523, 587, 531, 476, 420, 364)
    return laugh(ha, 5.64, 'o', 0.99, voiced=0.128, air=0.087, rough=0.2, fade=0.64, opening=0.7, jitter=0.048, wide=1.235, bright=0.944)


def cry(top=556, wail=0.945, vowel='ae', size=1.325, rough=0.0, opening=0.52, jitter=0.036, wide=1.57, bright=0.59, air=0.088, shake=0.004, sob=0.3):
    """Llanto: un berrido y tres sollozos."""
    total = wail + 3 * (sob + 0.12) + 0.25
    n = int(SR * total)
    f0, loud, breath = [(0, top * 0.62), (0.14, top * 0.9), (wail * 0.45, top), (wail, top * 0.72)], [(0, 0), (0.1, 0.9), (wail * 0.5, 1), (wail, 0)], [(0, 0.3), (wail, 0.6)]
    at = wail
    for k in range(3):
        breath += [(at + 0.02, 1.6 - 0.3 * k), (at + 0.1, 0.5)]  # coge aire a tirones
        at += 0.12
        high = top * (0.92 - 0.08 * k)
        f0 += [(at, high * 0.85), (at + 0.05, high), (at + sob, high * 0.7)]
        loud += [(at, 0), (at + 0.04, 0.85 - 0.15 * k), (at + sob * 0.6, 0.5 - 0.1 * k), (at + sob, 0)]
        at += sob
    pitch = curve(f0, n) * (1 + shake * np.sin(2 * np.pi * 6.5 * np.arange(n) / SR))
    return voice(pitch, curve(loud, n), curve(breath, n), [(0, 'u'), (0.14, vowel), (total, vowel)], size, rough, opening, jitter, wide, bright, air)


def angry():
    """Gruñido: «¡grrr!»."""
    n = int(SR * 1.35)
    t = np.arange(n) / SR
    f0 = curve([(0, 105), (0.25, 128), (0.8, 118), (1.35, 88)], n)
    trill = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(26 + 2 * wander(n, 8)) / SR)) ** 1.5
    loud = curve([(0, 0), (0.08, 0.9), (0.9, 1), (1.3, 0), (1.35, 0)], n) * trill
    x = voice(f0, loud, loud * 1.6, [(0, 'r'), (0.8, 'r'), (1.35, 'u')], 0.95, 0.75, 0.5, 0.05)
    return np.tanh(level(x, 3)) * np.minimum(1, (t[-1] - t) / 0.05)


def clap(low=900, high=2100, ring=120):
    n = int(SR * 0.06)
    t = np.arange(n) / SR
    center = rng.uniform(low, high)
    return level(band(noise(n), center * 0.6, min(center * 1.7, 9000)) * np.exp(-t * ring * rng.uniform(0.8, 1.25)) * np.minimum(1, t / 0.0008))


def well(people=94, low=1220, high=1600, ring=260, pace=4.7, far=0.55, hall=0.0):
    """Aplausos del público."""
    x = np.zeros(int(SR * 2.4))
    hands = [clap(low, high, ring) for _ in range(60)]
    for person in range(int(people)):
        step, at, near = rng.uniform(pace * 0.8, pace * 1.2), rng.uniform(0, 0.3), rng.uniform(far, 1) ** 2
        while at < 2.2:
            put(x, at, hands[rng.integers(60)], near * min(1, 0.4 + at * 2) * min(1, max(0, 2.25 - at) / 0.9))
            at += rng.normal(1, 0.06) / step
    m = int(SR * 0.35)
    echo = noise(m) * np.exp(-np.arange(m) / SR * 14)
    size = x.size + m
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(echo / np.sqrt((echo ** 2).sum()), size), size)[: x.size]
    return x + hall * wet


def queen():
    """«Mmm… ¡mua!»"""
    x = np.zeros(int(SR * 1.5))
    n = int(SR * 0.34)
    hum = voice(curve([(0, 225), (0.2, 265), (0.34, 250)], n), curve([(0, 0), (0.06, 0.7), (0.28, 0.8), (0.34, 0)], n), np.zeros(n), [(0, 'm'), (0.34, 'm')], 1.12)
    put(x, 0, level(hum, 0.35))
    # El beso: los labios rechinan hacia dentro y se despegan
    n = int(SR * 0.15)
    t = np.arange(n) / SR
    for harmonic, volume in ((1, 1), (2.02, 0.5), (3.1, 0.3)):
        f = harmonic * curve([(0, 1250), (0.09, 1900), (0.15, 2900)], n)
        squeak = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.05 * wander(n, 90))) / SR)
        put(x, 0.35, squeak * (t / t[-1]) ** 1.3 * (0.6 + 0.4 * wander(n, 120)), 0.3 * volume)
    put(x, 0.35, level(band(noise(n), 1800, 6000)) * (t / t[-1]) ** 2, 0.5)
    pop = np.exp(-np.arange(int(SR * 0.03)) / SR * 220)
    put(x, 0.5, level(band(noise(pop.size), 700, 3500) * pop), 1.0)
    n = int(SR * 0.3)
    ah = voice(curve([(0, 285), (0.3, 215)], n), curve([(0, 0), (0.03, 0.8), (0.3, 0)], n), curve([(0, 1.5), (0.3, 0.6)], n), [(0, 'o'), (0.05, 'a'), (0.3, 'a')], 1.12)
    put(x, 0.51, level(ah, 0.55))
    for i, f in enumerate((1568, 2093)):
        put(x, 0.78 + i * 0.1, bell(f, 0.6), 0.05)
    return x


def raspberry(length):
    n = int(SR * length)
    t = np.arange(n) / SR
    rate = curve([(0, 44), (length * 0.4, 36), (length, 24)], n) * (1 + 0.16 * wander(n, 25))
    p = np.cumsum(rate) / SR % 1
    flap = np.exp(-p * 7) * np.minimum(1, p / 0.03)
    air = band(noise(n), 250, 3800) * 0.6 + band(noise(n), 300, 900)
    low = np.sin(2 * np.pi * np.cumsum(rate * 3) / SR)
    return level((air * flap + 0.5 * low * flap) * np.minimum(1, t / 0.03) * np.clip((length - t) / 0.08, 0, 1))


def jester():
    """«¡Ña, ña, ña!», pedorreta y cascabeles."""
    tune = ((392, 0.17), (330, 0.17), (440, 0.17), (392, 0.17), (330, 0.24))
    n = int(SR * (sum(d for _, d in tune) + 0.1))
    f0, loud, vowels, at = np.full(n, 330.0), np.zeros(n), [], 0.0
    t = np.arange(n) / SR
    for f, d in tune:
        f0[t >= at] = f
        loud += np.clip((t - at) / 0.03, 0, 1) * np.clip((at + d - 0.015 - t) / 0.03, 0, 1) * ((t >= at) & (t < at + d))
        vowels += [(at, 'i'), (at + 0.06, 'ae'), (at + d - 0.02, 'ae')]
        at += d
    sing = voice(np.convolve(f0, np.ones(500) / 500, 'same') + 1, loud, loud * 0.2, vowels, 1.12, 0.1, 0.45)
    x = np.zeros(int(SR * 1.95))
    put(x, 0, level(sing, 0.75))
    put(x, 1.02, raspberry(0.75), 0.9)
    for k in range(7):
        put(x, 0.08 + k * 0.17, bell(rng.uniform(4200, 5600), 0.16), 0.07)
    return x


def wizard():
    """«¡Ooooh!» y chispas de magia."""
    n = int(SR * 1.25)
    f0 = curve([(0, 150), (0.3, 255), (0.55, 270), (1.0, 170), (1.25, 140)], n) * (1 + 0.012 * np.sin(2 * np.pi * 5.2 * np.arange(n) / SR))
    ooh = voice(f0, curve([(0, 0), (0.1, 0.7), (0.5, 1), (0.95, 0.6), (1.2, 0), (1.25, 0)], n), np.full(n, 0.5), [(0, 'u'), (0.3, 'o'), (0.6, 'o'), (1.25, 'u')], 1.0, 0.05)
    x = np.zeros(int(SR * 2.0))
    put(x, 0.0, level(ooh, 0.95))
    for i, f in enumerate((1319, 1568, 1976, 2349, 2637, 3136)):
        put(x, 0.62 + i * 0.075, bell(f, 0.8), 0.08)
    return x


def knight(decay=60, hiss=0.8, gap=0.075, plates=10, moan=0.45, many=30, mild=0.5):
    """Tiembla la armadura y él también."""
    x = np.zeros(int(SR * 1.7))
    n = int(SR * 1.35)
    t = np.arange(n) / SR
    shiver = 0.5 + 0.5 * np.sin(2 * np.pi * 9.5 * t)
    f0 = curve([(0, 270), (0.4, 330), (1.35, 285)], n) * (1 + 0.05 * shiver)
    fear = voice(f0, curve([(0, 0), (0.08, 1), (1.05, 0.8), (1.35, 0)], n) * (0.25 + 0.75 * shiver), np.full(n, 0.6), [(0, 'u'), (0.5, 'o'), (1.35, 'u')], 1.05)
    helmet = np.copy(fear)  # la voz rebota dentro del yelmo
    for delay, gain in ((0.0031, 0.6), (0.0052, 0.45), (0.0083, 0.3)):
        helmet += gain * np.roll(fear, int(delay * SR))
    put(x, 0.05, level(helmet), moan)
    # Cada placa tiene sus propios modos, nada afinados entre sí
    m = int(SR * 0.16)
    s = np.arange(m) / SR
    armor = []
    for plate in range(int(plates)):
        modes = rng.uniform(1400, 9500, int(many))
        ring = sum(rng.uniform(1 - mild, 1) * np.sin(2 * np.pi * f * s + rng.uniform(0, 6)) * np.exp(-s * decay * rng.uniform(0.7, 2)) for f in modes)
        armor.append(level(level(ring) + hiss * level(band(noise(m), 1500, 9000) * np.exp(-s * 300))))
    at = 0.0
    while at < 1.4:
        put(x, at, armor[rng.integers(len(armor))], rng.uniform(0.2, 0.6))
        at += gap * rng.uniform(0.6, 1.5)
    return x


def snail():
    """Ronquido y silbido: «jjjj… fiuuu»."""
    x = np.zeros(int(SR * 2.4))
    n = int(SR * 1.05)
    rate = curve([(0, 38), (0.5, 48), (1.05, 40)], n) * (1 + 0.12 * wander(n, 20))
    p = np.cumsum(rate) / SR % 1
    flutter = np.exp(-p * 4.5) * np.minimum(1, p / 0.05)
    air = noise(n) * (0.25 + flutter) + 1.5 * np.diff(flutter, prepend=0) * 60
    swell = curve([(0, 0), (0.25, 0.6), (0.8, 1), (1.0, 0.25), (1.05, 0)], n)
    snore = mouth(air * swell, [(0, (420, 1100, 2300)), (0.8, (560, 1350, 2500)), (1.05, (450, 1200, 2300))], 0.95, 1.6)
    put(x, 0, level(snore))
    n = int(SR * 0.95)
    f = curve([(0, 1150), (0.25, 1500), (0.95, 780)], n) * (1 + 0.012 * np.sin(2 * np.pi * 6 * np.arange(n) / SR))
    env = curve([(0, 0), (0.12, 1), (0.6, 0.7), (0.95, 0)], n)
    whistle = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.05 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    put(x, 1.25, whistle * env, 0.24)
    put(x, 1.25, level(band(noise(n), 900, 5000) * env), 0.16)
    return x


def viking(top=386, long=0.95, size=1.13, rough=0.176, opening=0.588, jitter=0.033, wide=1.27, bright=0.436, air=0.149, drive=2.27, vowel='a', horn=0.16, men=5, spread=0.2):
    """Grito de guerra de varios vikingos, con cuerno."""
    x = np.zeros(int(SR * (long + 1.1)))
    crowd = np.zeros(x.size)
    for man in range(int(men)):
        high, late, last = top * (1 + spread * rng.uniform(-1, 1)), rng.uniform(0, 0.07) * (man > 0), long * rng.uniform(0.85, 1.05)
        n = int(SR * (last + 0.4))
        f0 = curve([(0, high * 0.55), (0.14, high * 0.88), (last * 0.5, high), (last, high * 0.88), (last + 0.4, high * 0.55)], n)
        loud = curve([(0, 0), (0.05, 1), (last, 1), (last + 0.35, 0), (last + 0.4, 0)], n)
        shout = voice(f0, loud, np.full(n, 1.3) * loud, [(0, 'o'), (0.1, vowel), (last, vowel), (last + 0.4, 'o')],
                      size * rng.uniform(0.93, 1.07), rough, opening, jitter, wide, bright, air)
        put(crowd, late, np.tanh(level(shout, drive)), 1 if man == 0 else rng.uniform(0.45, 0.8))
    x += level(crowd)
    m = int(SR * 1.1)
    t = np.arange(m) / SR
    blow = sum(np.sin(2 * np.pi * 147 * k * t) / k * np.minimum(1, t / (0.02 * k + 0.02)) for k in range(1, 14)) * np.clip((1.1 - t) / 0.4, 0, 1)
    put(x, long - 0.05, level(blow), horn)
    return x


def dragon(top=96, long=1.2, size=0.945, rough=0.39, opening=0.5, jitter=0.09, wide=0.926, bright=0.5, air=0.15, drive=3.5, flutter=25.5, deep=0.3, flame=0.22, trill=0.82):
    """Rugido y llamarada."""
    n = int(SR * (long + 0.4))
    f0 = curve([(0, top * 0.65), (long * 0.25, top), (long * 0.6, top * 0.88), (long + 0.4, top * 0.45)], n)
    loud = curve([(0, 0), (0.12, 0.8), (long * 0.3, 1), (long * 0.8, 0.85), (long + 0.35, 0), (long + 0.4, 0)], n)
    beat = (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(flutter + 2 * wander(n, 8)) / SR)) ** 1.5  # la garganta retumba
    grain = (0.55 + 0.45 * np.abs(wander(n, flutter))) * (1 - trill + trill * beat)
    throat = voice(f0, loud * grain, loud * 3.2 * grain, [(0, (300, 750, 1700)), (long * 0.25, (640, 1150, 2300)), (long * 0.8, (560, 1000, 2100)), (long + 0.4, (280, 650, 1600))], size, rough, opening, jitter, wide, bright, air)
    low = voice(f0 * 0.5, loud, loud * 2, [(0, (180, 520, 1200)), (long * 0.3, (320, 760, 1500)), (long + 0.4, (170, 480, 1200))], size * 0.94, 0.6, 0.5, 0.08, 1.6, bright, air)
    x = np.zeros(int(SR * (long + 1.2)))
    put(x, 0, np.tanh(level(throat, drive) + level(low, 1.6 * deep)))
    m = int(SR * 1.1)
    env = curve([(0, 0), (0.3, 1), (0.6, 0.7), (1.1, 0)], m)
    fire = band(noise(m), 120, 1400) + 0.35 * band(noise(m), 1400, 7000) * (0.5 + np.abs(wander(m, 28)))
    put(x, long * 0.75, level(fire * env), flame)
    return x


SOUNDS = dict(laugh=scroll_laugh, cry=cry, angry=angry, well=well, king=king, queen=queen, jester=jester, wizard=wizard,
              knight=knight, snail=snail, viking=viking, dragon=dragon)


# La mejor toma de cada una (el azar cambia el soplo y el ritmo)
TAKES = dict(laugh=11, cry=2, angry=11, well=13, king=2, queen=5, jester=14, wizard=2, knight=9, snail=10, viking=4, dragon=14)


def finish(x, room=0.1, rms=-15.5):
    x = np.concatenate([x, np.zeros(int(SR * 0.18))])
    t = np.arange(int(SR * 0.3)) / SR
    echo = noise(t.size) * np.exp(-t * 17)
    echo[: int(0.009 * SR)] = 0
    echo /= np.sqrt((echo ** 2).sum())
    wet = np.fft.irfft(np.fft.rfft(x, x.size + t.size) * np.fft.rfft(echo, x.size + t.size))[: x.size]
    x = sosfilt(butter(2, 70, 'high', fs=SR, output='sos'), x + room * wet)
    # El volumen se mide donde suena de verdad, no en los silencios
    power = np.convolve(x ** 2, np.ones(2205) / 2205, 'same')
    active = power > power.max() * 0.03
    x *= 10 ** (rms / 20) / np.sqrt((x[active] ** 2).mean())
    x = np.tanh(x * 1.1) / 1.1
    return x * np.clip((x.size - np.arange(x.size)) / (0.05 * SR), 0, 1)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[1:] or SOUNDS:
        rng = np.random.default_rng(TAKES[name])
        x = finish(SOUNDS[name]())
        path = os.path.join(OUT, name + '.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1',
                        '-b:a', '64k', path], input=(np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
        print(f'{name}: {x.size / SR:.2f} s, pico {np.abs(x).max():.2f}, {os.path.getsize(path) // 1024} KB')
