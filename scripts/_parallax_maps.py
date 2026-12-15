"""Bake tileable shader inputs for Parallax with NumPy and Pillow."""
from pathlib import Path

import numpy as np
from PIL import Image

out = Path(__file__).resolve().parents[1] / "parallax"
rng = np.random.default_rng(8153)


def noise(x, y, w, h):
    table = rng.standard_normal((h, w), dtype=np.float32)
    x, y = (x * w) % w, (y * h) % h
    i, j = x.astype("i") % w, y.astype("i") % h
    a, b = (i + 1) % w, (j + 1) % h
    u, v = x - np.floor(x), y - np.floor(y)
    u, v = u*u*(3-2*u), v*v*(3-2*v)
    return ((1-u)*table[j, i] + u*table[j, a])*(1-v) + ((1-u)*table[b, i] + u*table[b, a])*v


def field(x, y, w, h, n, decay=.6):
    return sum(noise(x, y, w << k, h << k)*decay**k for k in range(n))


def grid(w, h):
    return np.arange(w, dtype='f')[None, :] / w, np.arange(h, dtype='f')[:, None] / h


def save(name, pixels, quality):
    Image.fromarray(np.uint8(np.clip(pixels, 0, 255))).save(out / name, quality=quality, method=5, subsampling=0)


def galaxy():
    w, h = 4096, 2048
    x, y = grid(w, h)
    lane = y - .5 + .086*np.sin(18.85*(x-.52)) + .17*np.sin(6.283*(x-.47))
    v = x + .014*field(x, y, 16, 8, 8)
    u = y + .023*field(x, y, 18, 9, 8)
    cloud = field(v, u, 22, 11, 9, .68)
    dust = field(v, u, 54, 27, 7, .69)
    wisps = field(x, y, 100, 50, 6, .76)
    gas = np.exp(-abs(lane)*8 + .56*cloud + .22*wisps)
    gas *= .19 + .81/(1 + np.exp(2*dust))
    gas *= np.minimum(1, 5*np.sin(y*np.pi))
    glow = 1 - np.exp(-gas*.5)
    col = np.array([3., 5., 10.], 'f') + glow[..., None]*np.array([58, 85, 108], 'f')
    col += np.maximum(0, glow-.67)[..., None]*np.array([132, 95, 69], 'f')
    col += np.exp(-abs(lane)*14 + .27*dust)[..., None]*np.array([6., 7., 9.], 'f')
    col += rng.standard_normal((h, w, 1), dtype='f')*1.65
    # Galactic dust, subpixel stars, and a smaller population of bright giants.
    for count, size in [(170000, 0), (9500, 1), (1400, 4), (110, 13)]:
        i, j = rng.integers(w, size=count), rng.integers(h, size=count)
        power = (rng.random(count)**3*185+22) * np.sin(np.pi*j/h)**.7
        power *= (1 + 3*glow[j, i]) * (.48 if not size else 1.5)
        tint = rng.uniform(-.4, .4, count)
        color = np.stack([1+tint, 1+tint*.32, 1-tint*.6], axis=1) * power[:, None]
        for dx in range(-size, size+1):
            for dy in range(-size, size+1):
                d = np.hypot(dx, dy)
                falloff = np.exp(-d*d/(.66+size*.064)) + .17*np.exp(-d/(.2+size*.27))
                if falloff > .001:
                    col[(j+dy) % h, (i+dx) % w] += color * falloff
    save('deep-space.webp', col, 94)


def turbulence():
    x, y = grid(1024, 1024)
    u = x + .013*field(x, y, 12, 12, 7)
    v = y + .012*field(x, y, 10, 12, 7)
    gas = field(u, v, 9, 9, 9, .64)
    plasma = field(x, y+.005*gas, 10, 95, 5, .79)
    bands = field(x, y, 2, 174, 4, .8)
    rock = field(x, y, 14, 14, 8, .77)
    save('turbulence.jpg', 127 + np.stack([gas*37, plasma*27+bands*20, rock*33], -1), 95)


if __name__ == '__main__':
    galaxy()
    turbulence()
