"""Compile the fixed-camera Widener comparison, source photograph and roof section."""

import argparse
import json
from pathlib import Path
from io import BytesIO

import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import patheffects
from matplotlib.lines import Line2D
import numpy as np
from PIL import Image
from shapely import Polygon, unary_union

ROOT = Path(__file__).resolve().parents[1]


def section(triangles, xs, zs):
    top = np.full(xs.shape, -np.inf)
    for a, b, c in triangles:
        normal = np.cross(b - a, c - a)
        if abs(normal[1]) < 0.13 or abs(normal[1]) < 0.18 * np.linalg.norm(normal):
            continue
        dx, dz = xs - a[0], zs - a[2]
        u = (dx * (c[2] - a[2]) - dz * (c[0] - a[0])) / -normal[1]
        v = ((b[0] - a[0]) * dz - (b[2] - a[2]) * dx) / -normal[1]
        inside = (u >= 0) & (v >= 0) & (u + v <= 1)
        height = a[1] - (normal[0] * dx[inside] + normal[2] * dz[inside]) / normal[1]
        top[inside] = np.maximum(top[inside], height)
    return top


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('cache', type=Path)
    args.add_argument('before', type=Path)
    args.add_argument('after', type=Path)
    args.add_argument(
        '--output', type=Path, default=ROOT / 'research/widener-lidar-comparison.webp'
    )
    a = args.parse_args()
    world = json.loads((ROOT / 'assets/world.json').read_text())
    m = next(m for m in world['meshes'] if m['id'] == '318-24')
    raw = np.fromfile(ROOT / 'assets/structures.bin', '<f4').reshape(-1, 3)
    city = raw[m['start'] : m['start'] + m['count']].reshape(-1, 3, 3)
    repaired = np.fromfile(a.cache / 'widener-render/widener.bin', '<f4').reshape(-1, 3, 3)
    deck = unary_union(
        [Polygon(tri[:, ::2]) for tri in city if np.all(abs(tri[:, 1] - 16.80) < 0.01)]
    )
    r = np.load(a.cache / 'residuals/318-24.npz')
    registration = json.loads((ROOT / 'research/lidar-roof-registration.json').read_text())
    photo_fit = next(row for row in registration['buildings'] if row['id'] == '318-24')
    photo = Image.open(ROOT / 'assets/references/roof-survey/318-24.webp')
    direction = np.array([0.230, -0.973])
    direction /= np.linalg.norm(direction)
    center = np.array([39.84, -267.16])
    ab = np.linspace(-18, 18, 721)
    line = center + ab[:, None] * direction
    dx = r['x'] - center[0]
    dz = r['z'] - center[1]
    along = dx * direction[0] + dz * direction[1]
    cross = -dx * direction[1] + dz * direction[0]
    hits = (abs(cross) < 0.34) & (abs(along) <= 18) & r['roofSample']
    paper = '#f8f6ef'
    ink = '#222e31'
    grey = '#596365'
    warm = '#bb5b2c'
    cool = '#24848c'
    fig = plt.figure(figsize=(12, 8.35), facecolor=paper)
    fig.text(
        0.036,
        0.955,
        'Inside the roof of Widener Library',
        fontfamily='DejaVu Serif',
        fontsize=24,
        color=ink,
    )

    def label(x, y, s):
        fig.text(x, y, s, fontsize=13, weight='bold', color=ink)

    label(0.036, 0.897, 'Cambridge source mesh')
    label(0.512, 0.897, 'Roof restored in the game')
    for x, path in ((0.036, a.before), (0.512, a.after)):
        ax = fig.add_axes([x, 0.545, 0.451, 0.331])
        ax.imshow(Image.open(path), aspect='auto')
        ax.axis('off')
    label(0.036, 0.49, 'The two light courts from above')
    label(0.512, 0.49, 'Section through the central roof')
    ax = fig.add_axes([0.036, 0.105, 0.451, 0.352])
    photo_shift = np.array(photo_fit['photoOffsetM'])

    def px(v):
        return (np.asarray(v) + photo_shift - [-1, -320]) / 0.18

    ax.imshow(photo, aspect='equal')
    xy = np.asarray(deck.exterior.coords)
    ax.plot(*px(xy).T, color='#ffd876', lw=1.6)
    ends = px(line[[0, -1]])
    ax.plot(*ends.T, linestyle=(0, (4, 3)), color='white', lw=1.45)
    for letter, edge in zip('AB', ends):
        t = ax.annotate(
            letter,
            xy=edge,
            xytext=(6, 1),
            textcoords='offset points',
            weight='bold',
            color='white',
            fontsize=11,
        )
        t.set_path_effects([patheffects.withStroke(linewidth=2.5, foreground='#263236')])
    ax.set_xlim(*px([[8, -290], [73, -242]])[:, 0])
    ax.set_ylim(*px([[0, -245], [0, -287]])[:, 1])
    ax.axis('off')
    ax2 = fig.add_axes([0.559, 0.167, 0.395, 0.262], facecolor=paper)
    ax2.plot(ab + 18, section(city, *line.T), color=warm, lw=2, label='Original mesh')
    ax2.plot(ab + 18, section(repaired, *line.T), color=cool, lw=2, label='Restored roof')
    ax2.scatter(
        along[hits] + 18,
        (r['scan'] - r['ground'])[hits],
        s=6,
        alpha=0.7,
        edgecolors='none',
        color=ink,
        label='Laser returns',
        zorder=3,
    )
    ax2.set_xlim(0, 36)
    ax2.set_ylim(15.95, 26.4)
    ax2.set_xticks([0, 6, 12, 18, 24, 30, 36])
    ax2.set_yticks([16, 18, 20, 22, 24, 26])
    ax2.set_xlabel('Distance from A toward B (m)', fontsize=9, color=grey)
    ax2.set_ylabel('Height above mesh base (m)', fontsize=9, color=grey)
    ax2.tick_params(labelsize=8, color='#95a0a0', labelcolor=grey)
    ax2.spines[['top', 'right']].set_visible(False)
    ax2.spines[['bottom', 'left']].set_color('#a2aaaa')
    ax2.grid(axis='y', color='#d8dada', linewidth=0.65)
    ax2.set_axisbelow(True)
    ax2.legend(
        loc='upper center',
        bbox_to_anchor=(0.49, 1.14),
        ncol=3,
        frameon=False,
        fontsize=8,
        handlelength=1.35,
        columnspacing=0.9,
    )
    fig.text(
        0.036,
        0.089,
        'Gold outline follows the lower deck. Dashed line marks section A–B.',
        fontsize=8.5,
        color=grey,
    )
    fig.add_artist(
        Line2D([0.036, 0.963], [0.057, 0.057], transform=fig.transFigure, color='#c9cac4', lw=0.6)
    )
    fig.text(
        0.036,
        0.031,
        'Sources   Cambridge GIS 3D city model   /   USGS 3DEP, 2021   /   MassGIS spring 2025 orthophotography',
        fontsize=8.5,
        color=grey,
    )
    buf = BytesIO()
    fig.savefig(buf, format='png', dpi=145)
    buf.seek(0)
    Image.open(buf).convert('RGB').save(a.output, 'WEBP', quality=88, method=6)
    plt.close(fig)


if __name__ == '__main__':
    main()
