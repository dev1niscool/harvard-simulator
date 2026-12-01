"""Render original sound effects for the walk. Requires NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt

DEST = Path(__file__).resolve().parents[1] / 'assets' / 'sound'
RATE = 32000
rng = np.random.default_rng(1636)


def write(name, samples, level=.75):
    samples = samples * level / max(np.max(abs(samples)), .0001)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE),
                    '-ac', '1', '-i', '-', '-codec:a', 'libmp3lame', '-q:a', '5',
                    str(DEST / (name + '.mp3'))],
                   input=samples.astype('<f4').tobytes(), check=True)


def time(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def noise(t, low, high):
    return sosfilt(butter(2, (low, high), btype='bandpass', fs=RATE, output='sos'),
                   rng.normal(0., 1., len(t)))


def bell(hz, duration, russian=False):
    t = time(duration)
    values = np.zeros_like(t)
    # Hum, prime, tierce, quint, nominal and upper partials decay at separate rates.
    ratios = [.5, 1., 1.196, 1.5, 2., 2.68, 3.01, 4.18, 5.42]
    if russian:
        ratios = [.49, .997, 1.224, 1.571, 1.983, 2.751, 3.18, 4.36, 5.42]
    amps = [.25, .40, .30, .14, .64, .17, .15, .13, .09]
    for i, (ratio, amp) in enumerate(zip(ratios, amps)):
        decay = duration / (1.65 + .61 * i)
        angle = 2 * np.pi * hz * ratio * t
        beating = .80 * np.sin(angle) + .20 * np.sin(angle * (1 + .0008 * (1 + i / 3)))
        values += amp * beating * np.exp(-t / decay) * (1 - np.exp(-t / (.005 + .012 / (i + 1))))
    values += noise(t, 450, 5200) * .16 * np.exp(-t / .017)
    values *= np.minimum(1, (duration - t) / .34)
    return values


def peal():
    signal = np.zeros(RATE * 17)
    # An original zvon phrase: independent bass strokes and an interlocking treble rhythm.
    for hz, hits, decay, weight in [
        (147, [0, 4.15, 8.2], 8.2, .84),
        (214, [1.05, 3.12, 5.19, 7.2, 9.27], 5.2, .49),
        (375, [.55, 1.56, 2.60, 4.68, 5.71, 6.74, 8.79, 9.82], 3.0, .36),
        (542, [2.08, 2.32, 3.62, 5.98, 6.21, 7.71, 10.34], 2.6, .24)
    ]:
        for hit in hits:
            start = int(hit * RATE)
            struck = bell(hz, decay, True)
            signal[start:start + len(struck)] += weight * struck
    return signal


def ambience():
    # Seamless ambient beds mix a preroll into the end, with no drop to silence at the join.
    t = time(32)
    shore = noise(t, 90, 850) * .025
    street = noise(t, 60, 640) * .13
    for at in np.arange(-1, 35, 1.2):
        dt = t - at - rng.uniform(0, .75)
        crest = np.exp(-((dt - .45) / .42) ** 2)
        backwash = np.exp(-((dt - 1.1) / .54) ** 2)
        shore += .22 * noise(t, 220, 1650) * crest + .10 * noise(t, 800, 2800) * backwash
    for at in [-3.4, 2.7, 8.88, 17.1, 24.6, 30.3]:
        dt = t - at
        distance = np.sqrt(1 + (dt / 2.0)**2)
        whoosh = noise(t, 420, 1150) * .35 + noise(t, 80, 360) * .42
        street += whoosh / distance**1.9
    def wrap(signal):
        overlap = RATE * 2
        mix = np.linspace(0, 1, overlap)
        signal[-overlap:] = signal[-overlap:] * (1-mix) + signal[:overlap] * mix
        return signal[overlap:]
    write('river-lap', wrap(shore))
    write('memorial-drive', wrap(street))


def footsteps():
    t = time(.29)
    for material, upper, grit in [('stone', 2300, .21), ('earth', 1150, .38),
                                 ('brick', 1950, .22), ('gravel', 4600, .62)]:
        heel = np.sin(2*np.pi*(106*t - 55*t*t)) * np.exp(-t/.033)
        toe = np.exp(-((t-.069)/.024)**2) * .34
        sound = .72*heel*(1-np.exp(-t/.003)) + noise(t, 180, upper)*(.90*np.exp(-t/.038) + toe)
        grains = np.zeros_like(t)
        for onset in rng.uniform(.032,.18,45 if material=='gravel' else 11):
            dt = np.maximum(t-onset,0)
            grains += (t>onset) * np.exp(-dt/.0036) * rng.uniform(.3,1)
        sound += noise(t, 500, upper*1.4) * grains * grit
        write('step-'+material, sound)


if __name__ == '__main__':
    DEST.mkdir(parents=True, exist_ok=True)
    write('memorial-bell', bell(261.6256, 8.5))
    write('lowell-peal', peal())
    ambience()
    footsteps()
