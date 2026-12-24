"""Composes the sound of the site from nothing but arithmetic: a lullaby on a felt piano, wind, rain, a purr.

Every file loops without a seam: tails that go past the end are folded back onto the beginning.
Run: python assets/audio.py   (numpy, scipy, ffmpeg) -> public/audio/*.m4a
"""
import os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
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


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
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
    rain(); wind(); purr()
