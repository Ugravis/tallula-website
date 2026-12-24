"""Composes the sound of the site from nothing but arithmetic: a lullaby on a felt piano, wind, rain, a purr.

Every file loops without a seam: tails that go past the end are folded back onto the beginning.
Run: python assets/audio.py   (numpy, scipy, ffmpeg) -> public/audio/*.m4a
"""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt
from scipy.io import wavfile

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio")
rng = np.random.default_rng(15)
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(n):
    k = NAMES[n[0]] + n.count("#") - n.count("b")
    return 440 * 2 ** ((k + 12 * (int(n[-1]) + 1) - 69) / 12)


def band(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x, axis=0)


def piano(f, vel, length):
    """Felt piano: two slightly detuned strings, stretched partials that die sooner the higher they are."""
    t = np.arange(int(length * SR)) / SR
    y = np.zeros_like(t)
    b = 0.00035 * (f / 220) ** 1.2
    for det in (-0.35, 0.4):
        for k in range(1, 13):
            fk = f * 2 ** (det / 1200) * k * np.sqrt(1 + b * k * k)
            if fk > 7000: break
            amp = np.exp(-0.62 * (k - 1) * (1.25 - 0.5 * vel)) * (0.5 if k == 7 else 1)
            slow = 2.6 * (220 / f) ** 0.45 / (1 + 0.42 * (k - 1))
            y += amp * np.sin(2 * np.pi * fk * t + rng.uniform(0, 6.28)) * (0.65 * np.exp(-t / (slow * 0.35)) + 0.35 * np.exp(-t / slow))
    y *= 1 - np.exp(-t / 0.006)
    thud = band(rng.normal(size=t.size), "lowpass", 420) * np.exp(-t / 0.028) * 0.5
    y = (y + thud) * vel
    y[-2000:] *= np.linspace(1, 0, 2000)
    return y


def reverb(seconds, tone, seed):
    r = np.random.default_rng(seed)
    t = np.arange(int(seconds * SR)) / SR
    ir = r.normal(size=(t.size, 2)) * np.exp(-t * 6.9 / seconds)[:, None]
    ir = band(band(ir, "lowpass", tone, 1), "highpass", 160, 1) * (1 - np.exp(-t / 0.018))[:, None]
    return ir / np.sqrt((ir**2).sum(0))


def fold(x, n):
    out = np.zeros((n, 2))
    for i in range(0, len(x), n):
        out[: len(x[i : i + n])] += x[i : i + n]
    return out


def seamless(x, fade):
    """Crossfades the end of a noise into its beginning (equal power)."""
    f = int(fade * SR)
    w = np.linspace(0, np.pi / 2, f)[:, None]
    y = x[:-f].copy()
    y[:f] = x[:f] * np.sin(w) + x[-f:] * np.cos(w)
    return y


def save(name, x, peak, rate="112k"):
    x = x / np.abs(x).max() * peak
    tmp = os.path.join(OUT, name + ".wav")
    wavfile.write(tmp, SR, (x * 32767).astype(np.int16))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-map_metadata", "-1", "-c:a", "aac", "-b:a", rate, "-movflags", "+faststart", os.path.join(OUT, name + ".m4a")], check=True)
    os.remove(tmp)
    print(name, round(len(x) / SR, 2), "s")


def music(name, beat, chords, tune, tone, pad_level):
    """Three beats to the bar, one chord a bar: bass, then two quiet notes, under the tune."""
    bars = len(chords)
    n = int(bars * 3 * beat * SR)
    dry = np.zeros((n + 12 * SR, 2))

    def add(at, note, vel, length, pan):
        s = piano(hz(note), vel, length)
        i = int(max(0, at + rng.normal(0, 0.012)) * SR)
        dry[i : i + s.size, 0] += s * np.cos(pan * np.pi / 2)
        dry[i : i + s.size, 1] += s * np.sin(pan * np.pi / 2)

    for i, ch in enumerate(chords):
        t0 = i * 3 * beat
        for j, note in enumerate(ch[:3]):
            add(t0 + j * beat, note, (0.40, 0.22, 0.25)[j] * rng.uniform(0.9, 1.08), 7, (0.36, 0.44, 0.5)[j])
    for bar, at, note, vel in tune:
        add((bar * 3 + at) * beat, note, vel * rng.uniform(0.93, 1.05), 7, 0.6)

    pad = np.zeros((n + 12 * SR, 2))
    for i, ch in enumerate(chords):
        length = int((3 * beat + 5) * SR)
        t = np.arange(length) / SR
        env = np.minimum(1, t / 2.6) * np.minimum(1, (t[-1] - t) / 4.5)
        for note in ch:
            for side in (0, 1):
                f = hz(note) * 2 ** (rng.uniform(-5, 5) / 1200)
                wave = sum(np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6.28)) / k**2.1 for k in (1, 2, 3, 4))
                at = int(i * 3 * beat * SR)
                pad[at : at + length, side] += wave * env * (1 + 0.15 * np.sin(2 * np.pi * 0.11 * t + side))
    pad = band(pad, "lowpass", tone * 0.4)
    ir = reverb(5.5, tone, 3)
    mix = dry * 0.8 + pad * pad_level
    wet = np.stack([fftconvolve(mix[:, c], ir[:, c]) for c in (0, 1)], 1)
    out = wet * 0.62
    out[: len(mix)] += mix
    save(name, band(np.tile(fold(out, n), (2, 1)), "lowpass", tone * 2.4, 1)[n:], 0.62)


def rain():
    n = 26 * SR
    x = rng.normal(size=(n, 2))
    y = band(band(x, "highpass", 500, 1), "lowpass", 6500, 1) * 0.10 + band(x, "bandpass", (180, 700), 1) * 0.10
    for _ in range(2600):
        i, f, a, p = rng.integers(0, n - 4000), rng.uniform(900, 5200), rng.pareto(2.6) * 0.018, rng.uniform(0.1, 0.9)
        t = np.arange(2600) / SR
        d = np.sin(2 * np.pi * f * t * (1 + 1.5 * t)) * np.exp(-t * rng.uniform(180, 700)) * min(a, 0.22)
        y[i : i + 2600, 0] += d * (1 - p); y[i : i + 2600, 1] += d * p
    save("pluie", seamless(y, 3), 0.5)


def wind():
    n = 42 * SR
    t = np.arange(n) / SR
    y = np.zeros((n, 2))
    for f, q, speed in ((170, 90, 0.05), (340, 110, 0.083), (620, 120, 0.13)):
        g = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * speed * t + rng.uniform(0, 6.28))) ** 2
        y += band(rng.normal(size=(n, 2)), "bandpass", (f - q, f + q), 1) * g[:, None] * (170 / f) ** 0.8
    # Crickets, far away
    for f, pan, off in ((4180, 0.2, 0.0), (4420, 0.83, 0.37)):
        trill = (np.sin(2 * np.pi * 27 * t) > 0.1) * (((t + off) % 1.45) < 0.42) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.03 * t + pan * 9))
        s = np.sin(2 * np.pi * f * t) * band(trill.astype(float), "lowpass", 90, 1) * 0.012
        y[:, 0] += s * (1 - pan); y[:, 1] += s * pan
    save("vent", seamless(y, 5), 0.5, "80k")


def purr():
    """Breathing in and out: pulses at about 25 Hz, each one shaking a warm chest."""
    breath = 1.5
    n = int(breath * 2 * 5 * SR)
    y = np.zeros(n + SR)
    at = 0.0
    while at < n / SR:
        phase = (at / breath) % 2
        out = phase >= 1
        k = phase % 1
        level = np.sin(np.pi * min(1, k * 1.04)) ** 0.55 * (0.72 if out else 1)
        t = np.arange(int(0.05 * SR)) / SR
        p = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 0.6)) for f, a in ((52, 1), (105, 0.7), (190, 0.38), (330, 0.16)))
        p = (p + rng.normal(size=t.size) * 0.22) * np.exp(-t / 0.013) * (1 - np.exp(-t / 0.0016))
        i = int(at * SR)
        y[i : i + p.size] += p * level * rng.uniform(0.85, 1.1)
        at += 1 / ((23.5 if out else 26.5) + rng.normal(0, 0.35))
    y = band(y, "lowpass", 900)
    y[: SR] += y[n:]
    y = y[:n]
    save("ronron", np.stack([y, np.roll(y, 90) * 0.94], 1), 0.6, "80k")



def steps():
    """Someone runs on wet tarmac, a little way off: 165 steps a minute, left foot, right foot."""
    r = np.random.default_rng(165)
    n, gap = 16 * SR, 16 / 44
    y = np.zeros((n + SR, 2))
    for k in range(44):
        t = np.arange(int(0.3 * SR)) / SR
        heel = np.sin(2 * np.pi * (74 - 60 * t) * t) * np.exp(-t / 0.03)
        sole = band(r.normal(size=t.size), "bandpass", (300, 1500), 1) * np.exp(-t / 0.022) * 0.5
        water = band(r.normal(size=t.size), "bandpass", (2200, 6000), 1) * np.exp(-((t - 0.045) ** 2) / 0.0009) * r.uniform(0.1, 0.26)
        s = (heel + sole + water) * r.uniform(0.8, 1.05)
        i, p = round((k * gap + 0.02 + r.uniform(-0.006, 0.006)) * SR), 0.44 + 0.12 * (k % 2)
        y[i : i + s.size, 0] += s * (1 - p); y[i : i + s.size, 1] += s * p
    y[:SR] += y[n:]
    save("pas", band(y[:n], "lowpass", 3400, 1), 0.5, "80k")


def street():
    """A street behind other streets: a low hum, and a car now and then."""
    r = np.random.default_rng(800)
    n = 34 * SR
    t = np.arange(n) / SR
    y = band(r.normal(size=(n, 2)), "bandpass", (45, 190), 1) * 0.55
    for at, side, f in ((7, 1, 620), (17.5, -1, 480), (27, 1, 760)):
        g = np.exp(-(((t - at) / 2.3) ** 2))
        p = 0.5 + 0.42 * side * np.tanh((t - at) / 1.6)
        car = (band(r.normal(size=n), "bandpass", (120, f), 1) * 1.5 + np.sin(2 * np.pi * np.cumsum(62 - 6 * np.tanh(t - at)) / SR) * 0.12) * g
        y[:, 0] += car * (1 - p); y[:, 1] += car * p
    save("rue", seamless(y, 4), 0.5, "80k")


def concert():
    """The band under the roof: the lullaby of the night, picked up by a new wave quintet at 126 beats a minute.

    Drums, bass, a clean guitar in chorus, a second player on keys and machines, and a singer without words.
    """
    beat = 60 / 126
    bars = 32
    n = round(bars * 4 * beat * SR)
    room = 6 * SR
    bus = {k: np.zeros((n + room, 2)) for k in ("drums", "snare", "bass", "guitar", "lead", "pad", "arp", "voice", "fx")}

    def put(k, at, s, vel=1.0, pan=0.5):
        i = round(at * beat * SR)
        s = s[: n + room - i] * vel
        bus[k][i : i + s.size, 0] += s * np.cos(pan * np.pi / 2)
        bus[k][i : i + s.size, 1] += s * np.sin(pan * np.pi / 2)

    def string(f, length, bright, damp=0.996):
        """A plucked string: a burst of noise going round a delay line that dulls it (Karplus-Strong)."""
        period = SR / f
        p = int(period - 0.5)
        a = np.zeros(p + 2)
        a[0] = 1
        a[p], a[p + 1] = -damp * 0.5, -damp * 0.5
        burst = np.zeros(int(length * SR))
        burst[:p] = band(rng.uniform(-1, 1, p), "lowpass", bright, 1)
        y = lfilter([1], a, burst)
        y[-1500:] *= np.linspace(1, 0, 1500)
        # The line holds a whole number of samples: stretch the result to land on the note
        y = np.interp(np.arange(y.size) * (p + 0.5) / period, np.arange(y.size), y, right=0)
        return y / (np.abs(y).max() + 1e-9)

    def drive(x, gain, tone):
        return band(band(np.tanh(x * gain), "lowpass", tone), "highpass", 110, 1)

    def chorus(x):
        """Two copies whose delay wanders, one to each side: the shimmer of the clean guitar."""
        at = np.arange(len(x))
        out = x.copy()
        for side, phase in ((0, 0.0), (1, 2.1)):
            delay = (0.014 + 0.0035 * np.sin(2 * np.pi * 0.7 * at / SR + phase)) * SR
            out[:, side] = 0.72 * x[:, side] + 0.6 * np.interp(at - delay, at, x.mean(1), left=0)
        return out

    def saw(f, tm, top):
        return sum(np.sin(2 * np.pi * f * k * tm + k) / k for k in range(1, max(2, int(top / f) + 1)))

    def sung(f, tm, wob):
        """An open mouth: a buzzing throat through the resonances of an "a" that closes a little towards "o"."""
        phase = 2 * np.pi * f * np.cumsum(1 + wob) / SR
        s = np.zeros_like(tm)
        for k in range(1, int(4200 / f) + 1):
            fk = f * k
            open_, close = (sum(a * np.exp(-(((fk - c) / w) ** 2)) for c, w, a in v) for v in (((800, 130, 1), (1180, 150, 0.6), (2850, 260, 0.22)), ((520, 110, 1), (920, 130, 0.45), (2750, 260, 0.14))))
            mouth = np.exp(-tm / 0.9)
            s += np.sin(phase * k + k) * (open_ * mouth + close * (1 - mouth) + 0.02) / k**0.35
        return s + band(rng.normal(size=tm.size), "bandpass", (2200, 6000), 1) * 0.035

    t = np.arange(int(0.42 * SR)) / SR
    kick = np.sin(2 * np.pi * (47 * t + 5.2 * (1 - np.exp(-t / 0.028)))) * np.exp(-t / 0.13) + band(rng.normal(size=t.size), "highpass", 1800) * np.exp(-t / 0.004) * 0.25
    snare = np.sin(2 * np.pi * 188 * t) * np.exp(-t / 0.06) * 0.6 + band(rng.normal(size=t.size), "bandpass", (900, 7500), 1) * np.exp(-t / 0.095)
    hat = band(rng.normal(size=int(0.09 * SR)), "highpass", 7200) * np.exp(-np.arange(int(0.09 * SR)) / SR / 0.018)
    ride = band(rng.normal(size=int(0.35 * SR)), "highpass", 6200) * np.exp(-np.arange(int(0.35 * SR)) / SR / 0.09)
    tc = np.arange(int(2.2 * SR)) / SR
    crash = band(rng.normal(size=tc.size), "highpass", 3800) * np.exp(-tc / 0.55)

    turn = [("D", "D2", ["D3", "A3", "D4", "F4"]), ("Bb", "Bb1", ["Bb2", "F3", "D4", "F4"]), ("F", "F2", ["F3", "C4", "F4", "A4"]), ("C", "C2", ["C3", "G3", "E4", "G4"]),
            ("D", "D2", ["D3", "A3", "D4", "F4"]), ("Bb", "Bb1", ["Bb2", "F3", "D4", "F4"]), ("G", "G1", ["G2", "D3", "Bb3", "D4"]), ("A", "A1", ["A2", "E3", "C#4", "E4"])]
    for bar in range(bars):
        part, t0 = bar // 8, bar * 4
        _, low, chord = turn[bar % 8]
        calm = part == 2
        # Drums
        if bar % 8 == 0: put("drums", t0, crash, 0.34, 0.62)
        for b in ((0, 2.5) if calm else (0, 1.5, 2, 3.5) if bar % 2 else (0, 2, 2.5)): put("drums", t0 + b, kick, 1.0)
        for b in ((2,) if calm else (1, 3)): put("snare", t0 + b, snare, 0.62)
        if bar % 8 == 7:
            for i, b in enumerate((3.25, 3.5, 3.75)): put("snare", t0 + b, snare, 0.3 + 0.12 * i)
        for i in range(8): put("drums", t0 + i / 2, ride if calm or i % 4 == 3 else hat, (0.2 if i % 2 else 0.13) * rng.uniform(0.85, 1.1), 0.36)
        # Bass: straight quavers, an octave jump to breathe
        for i in range(8):
            f = hz(low) * (2 if i in (3, 7) and not calm else 1)
            tb = np.arange(int(beat * (0.48 if not calm else 0.5) * SR)) / SR
            s = sum(np.sin(2 * np.pi * f * k * tb) / k * np.exp(-tb * k * 1.6) for k in range(1, 9)) * (1 - np.exp(-tb / 0.004)) * np.minimum(1, (tb[-1] - tb) / 0.02)
            if not calm or i in (0, 3, 5): put("bass", t0 + i / 2, s, 0.5)
        # Clean guitar in broken chords, its echo answers three semiquavers later
        for i, k in enumerate((0, 1, 2, 3, 2, 1, 3, 2)):
            s = string(hz(chord[k]) * 2, 1.4, 5200, 0.993)
            put("guitar", t0 + i / 2, s, 0.34 * (1.15 if i % 4 == 0 else 1), 0.3)
            put("guitar", t0 + i / 2 + 0.75, s, 0.13, 0.75)
        # Crunchy fifths, from the second part on
        if part in (1, 3):
            for b, ln in ((0, 1.4), (1.5, 0.9), (2.5, 1.4)):
                raw = sum(string(hz(low) * r, ln * beat + 0.12, 3800, 0.997) for r in (2, 3, 4))
                put("guitar", t0 + b, drive(raw, 3.2, 3200), 0.23, 0.2)
                put("guitar", t0 + b + 0.012, drive(np.roll(raw, 60), 2.8, 2900), 0.21, 0.82)
        # Keys: a sequencer in semiquavers that opens like a door over eight bars, its echo crossing the room
        up = (chord + [chord[2], chord[1]]) if calm else (chord[1:] + chord[1:3])
        for i in range(16):
            if calm and i % 2: continue
            f = hz(up[i % len(up)]) * (4 if i % 8 == 6 else 2)
            ta = np.arange(int(0.2 * SR)) / SR
            door = 700 + 2600 * ((bar % 8 + i / 16) / 8) ** 1.4 * (0.45 if calm else 1)
            s = band(saw(f, ta, 9000), "lowpass", door) * np.exp(-ta / 0.075) * (1 - np.exp(-ta / 0.002)) * np.minimum(1, (ta[-1] - ta) / 0.01)
            v = 0.155 * (1.25 if i % 4 == 0 else 0.9)
            put("arp", t0 + i / 4, s, v, 0.68)
            for echo, (gain, pan) in enumerate(((0.42, 0.1), (0.2, 0.92), (0.09, 0.15)), 1): put("arp", t0 + i / 4 + 0.75 * echo, s, v * gain, pan)
        # Machines: a wind that rises into the next part, and a falling tone when it lands
        if bar % 8 == 6:
            tr = np.arange(int(8 * beat * SR)) / SR
            k = tr / tr[-1]
            hiss = rng.normal(size=tr.size)
            s = (band(hiss, "bandpass", (500, 1600), 1) * (1 - k) + band(hiss, "bandpass", (2200, 8500), 1) * k) * k**2.2 * np.minimum(1, (tr[-1] - tr) / 0.03)
            for side, ph in ((0.1, 0), (0.9, np.pi)): put("fx", t0, s * (0.7 + 0.3 * np.sin(2 * np.pi * tr / (beat / 2) + ph)), 0.16, side)
        if bar % 8 == 0 and part:
            td = np.arange(int(1.6 * SR)) / SR
            put("fx", t0, np.sin(2 * np.pi * np.cumsum(90 + 900 * np.exp(-td / 0.22)) / SR) * np.exp(-td / 0.42) * np.minimum(1, (td[-1] - td) / 0.05), 0.1, 0.4)
        tp = np.arange(int((4 * beat + 1.2) * SR)) / SR
        env = np.minimum(1, tp / 0.7) * np.minimum(1, (tp[-1] - tp) / 1.1)
        for note in chord[1:]:
            for side in (0.12, 0.88):
                f = hz(note) * 2 * 2 ** (rng.uniform(-8, 8) / 1200)
                put("pad", t0, sum(np.sin(2 * np.pi * f * k * tp + k) / k for k in range(1, 7)) * env, 0.05 if not calm else 0.085, side)

    # The tune of the lullaby: the singer first, then the keys alone, then the singer and a held guitar together
    tune = [(0, "A4", 1.5), (1.5, "F5", 2.5), (4, "E5", 1), (5, "D5", 3), (8, "C5", 1.5), (9.5, "A4", 1.5), (11, "C5", 1), (12, "G4", 1.5), (13.5, "C5", 2.5), (16, "D5", 1.5), (17.5, "F5", 1.5), (19, "A5", 1),
            (20, "Bb5", 2), (22, "A5", 1), (23, "F5", 1), (24, "G5", 1.5), (25.5, "D5", 1.5), (27, "Bb4", 1), (28, "C#5", 1.5), (29.5, "E5", 2.5)]
    for start in (8, 24):
        for at, note, ln in tune:
            tl = np.arange(int((ln * beat + 0.16) * SR)) / SR
            wob = 0.007 * np.minimum(1, np.maximum(0, tl - 0.25) / 0.35) * np.sin(2 * np.pi * 5.1 * tl) - 0.035 * np.exp(-tl / 0.045)
            env = (1 - np.exp(-tl / 0.035)) * np.minimum(1, (tl[-1] - tl) / 0.14)
            for det, pan, vel in ((0.0, 0.5, 1.0), (0.0032, 0.34, 0.42), (-0.0035, 0.66, 0.42)):
                put("voice", start * 4 + at + abs(det) * 5, sung(hz(note) / 2 * (1 + det), tl, wob) * env, 0.31 * vel, pan)
    for start, gain, soft in ((16, 0.2, True), (24, 0.12, False)):
        for at, note, ln in tune:
            tl = np.arange(int((ln * beat + 0.1) * SR)) / SR
            f = hz(note)
            wob = 0.0045 * np.minimum(1, np.maximum(0, tl - 0.22) / 0.3) * np.sin(2 * np.pi * 5.4 * tl)
            phase = 2 * np.pi * f * np.cumsum(1 + wob - 0.02 * np.exp(-tl / 0.025)) / SR
            env = (1 - np.exp(-tl / 0.008)) * np.minimum(1, (tl[-1] - tl) / 0.07)
            raw = sum(np.sin(phase * k) / k**1.15 for k in range(1, 10))
            s = band(raw, "lowpass", 1500) * env * np.exp(-tl / 1.1) * 0.8 if soft else drive(raw * env, 2.0, 3000) * (0.65 + 0.35 * np.exp(-tl / 0.5))
            put("lead", start * 4 + at, s, gain, 0.54)
            put("lead", start * 4 + at + 0.75, s, gain * 0.24, 0.2)
            put("lead", start * 4 + at + 1.5, s, gain * 0.13, 0.82)

    bus["guitar"] = chorus(bus["guitar"])
    bus["voice"] = band(bus["voice"], "highpass", 170, 1)
    bus["pad"] = band(bus["pad"], "lowpass", 1700, 1)
    bus["bass"] = band(np.tanh(bus["bass"] * 1.6), "lowpass", 1500, 1) * 0.44
    ir, attic = reverb(1.9, 4200, 9), reverb(0.9, 6500, 10)
    # The snare of those years: a large room cut short
    attic *= np.minimum(1, np.maximum(0, 0.24 - np.arange(len(attic)) / SR) / 0.03)[:, None]
    wet = lambda x, r: np.stack([fftconvolve(x[:, c], r[:, c])[: n + room] for c in (0, 1)], 1)
    dry = sum(bus.values())
    out = dry + wet(bus["guitar"] * 0.4 + bus["lead"] * 0.55 + bus["pad"] * 0.5 + bus["voice"] * 0.7 + bus["arp"] * 0.35 + bus["fx"] * 0.6, ir) * 0.5 + wet(bus["snare"], attic) * 0.7
    out = band(fold(out, n), "highpass", 32, 1)
    out = np.tanh(out / np.sqrt((out**2).mean()) * 0.27)
    for k, x in bus.items(): print(f"  {k}: {20 * np.log10(np.sqrt((x**2).mean()) + 1e-9):.1f} dB")
    print("concert: loudest", round(float(np.abs(out).max()), 2), "level", round(float(20 * np.log10(np.sqrt((out**2).mean()))), 1), "dB", "seam", round(float(np.abs(out[0] - out[-1]).max()), 3))
    save("concert", out, 0.8, "128k")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    if "concert" in sys.argv: sys.exit(concert())
    Dm, Bb, Gm, A, F, C = ["D2", "A3", "F4"], ["Bb2", "F3", "D4"], ["G2", "D3", "Bb3"], ["A2", "E3", "G3"], ["F2", "C4", "E4"], ["C3", "G3", "E4"]
    night = [Dm, Dm, Bb, Bb, Gm, Gm, A, A, Dm, F, Bb, Gm, C, F, A, A, Dm, Dm, Bb, Gm, Dm, A, Dm, Dm]
    tune = [(0, 0, "A4", .42), (1, 0, "F5", .5), (1, 2, "E5", .36), (2, 0, "D5", .48), (3, 0, "C5", .36), (3, 1, "A4", .32), (4, 0, "Bb4", .44), (4, 2, "D5", .38), (5, 0, "F5", .5),
            (5, 2, "E5", .34), (6, 0, "E5", .44), (6, 2, "D5", .34), (7, 0, "C#5", .42), (8, 0, "A4", .36), (8, 1, "D5", .42), (8, 2, "F5", .46), (9, 0, "A5", .56), (9, 2, "G5", .4), (10, 0, "F5", .5),
            (10, 2, "D5", .34), (11, 0, "Bb4", .4), (11, 2, "D5", .32), (12, 0, "E5", .46), (12, 2, "G5", .38), (13, 0, "A4", .42), (13, 2, "C5", .3), (14, 0, "D5", .4), (14, 2, "E5", .32), (15, 0, "C#5", .36),
            (17, 0, "D6", .26), (17, 1, "A5", .24), (18, 1, "F5", .28), (19, 0, "D6", .24), (19, 2, "Bb5", .22), (20, 1, "A5", .26), (21, 0, "G5", .24), (21, 2, "E5", .22), (22, 0, "D5", .32)]
    music("nuit", 1.02, night, tune, 2100, 0.036)
    Fa, Dm9, BbM, Cs, Am, Gm9 = ["F2", "C4", "A4"], ["D3", "A3", "E4"], ["Bb2", "F3", "A3"], ["C3", "G3", "F4"], ["A2", "E3", "C4"], ["G2", "F3", "Bb3"]
    dawn = [Fa, Fa, Dm9, Dm9, BbM, BbM, Cs, Cs, Fa, Am, BbM, Gm9, Cs, Dm9, BbM, Cs, Fa, Fa, BbM, Cs]
    tune = [(0, 1, "C5", .36), (0, 2, "F5", .4), (1, 0, "A5", .48), (2, 0, "G5", .42), (2, 2, "F5", .34), (3, 0, "E5", .4), (4, 0, "D5", .4), (4, 2, "F5", .34), (5, 0, "A5", .46), (6, 0, "G5", .44), (7, 0, "C5", .32), (7, 2, "E5", .3),
            (8, 0, "F5", .42), (8, 2, "A5", .4), (9, 0, "C6", .48), (9, 2, "B5", .3), (10, 0, "A5", .42), (10, 2, "F5", .32), (11, 0, "D5", .38), (12, 0, "E5", .36), (12, 2, "G5", .34), (13, 0, "A5", .42), (14, 0, "F5", .36), (14, 2, "D5", .3), (15, 0, "E5", .34),
            (17, 0, "C6", .24), (17, 2, "A5", .22), (18, 1, "F6", .2), (19, 0, "E6", .2)]
    music("aube", 0.96, dawn, tune, 2900, 0.030)
    rain(); wind(); purr(); steps(); street(); concert()
