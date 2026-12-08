#!/usr/bin/env python3
"""GUMF LED motion-graphics compositor.
Usage: mg.py input.mp4 output.mp4 [preview_seconds...]"""
import sys, subprocess, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
probe = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                                 'stream=width,height,r_frame_rate,nb_frames', '-of', 'csv=p=0', src]).decode().strip().split(',')
W, H = int(probe[0]), int(probe[1])
num, den = map(int, probe[2].split('/')); FPS = num / den
NF = int(probe[3])
DUR = NF / FPS
s = W / 2048.0  # base layout is 2048x1152

BG = np.array([251, 253, 250], np.float32)
YEL = np.array([251, 193, 58], np.float32)
BLK = np.array([20, 20, 20], np.float32)
PAL = [(232, 25, 75), (247, 147, 30), (251, 193, 58), (140, 198, 63), (74, 144, 217), (236, 64, 122), (155, 89, 182)]

def ease_out(x): x = min(max(x, 0), 1); return 1 - (1 - x) ** 3
def ease_io(x): x = min(max(x, 0), 1); return x * x * (3 - 2 * x)
def S(v): return int(round(v * s))

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
xb, yb = xx / s, yy / s          # base-space coords
U = xb + yb * 0.55               # diagonal coordinate for wipes
del xx, yy

# ---------- spotlight beams (computed at 1/4 res, upscaled) ----------
q = 4
gy, gx = np.mgrid[0:H // q, 0:W // q].astype(np.float32)
gxb, gyb = gx * q / s, gy * q / s
def beams(t):
    acc = np.zeros_like(gxb)
    for cx, ph, col in ((520, 0.0, 0), (1530, 1.7, 1)):
        ang = math.radians(-90 + 22 * math.sin(2 * math.pi * t / 6.0 + ph))
        dx, dy = gxb - cx, gyb - 1250
        a = np.arctan2(dy, dx)
        d = np.abs(np.angle(np.exp(1j * (a - ang))))
        cone = np.clip(1 - d / math.radians(9), 0, 1) ** 1.6
        fall = np.clip(1 - np.sqrt(dx * dx + dy * dy) / 1350, 0, 1)
        acc += cone * fall
    img = Image.fromarray((np.clip(acc, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)
    return np.asarray(img, np.float32) / 255

# ---------- particles ----------
rng = random.Random(27)
parts = []
for i in range(70):
    parts.append(dict(x=rng.uniform(380, 1700), y0=rng.uniform(0, 1), spd=rng.uniform(0.06, 0.14),
                      sway=rng.uniform(10, 40), ph=rng.uniform(0, 6.28), size=rng.uniform(7, 20),
                      col=rng.choice(PAL), kind=rng.choice(['dot', 'dot', 'ring', 'star', 'note', 'note'])))
burst = []
for i in range(90):
    ang = rng.uniform(-math.pi, 0)
    burst.append(dict(ang=ang, v=rng.uniform(250, 900), col=rng.choice(PAL), size=rng.uniform(6, 14),
                      rot=rng.uniform(0, 6.28), vr=rng.uniform(-8, 8)))

def star(d, cx, cy, r, col, a):
    pts = []
    for k in range(8):
        rr = r if k % 2 == 0 else r * 0.35
        th = k * math.pi / 4
        pts.append((cx + rr * math.cos(th), cy + rr * math.sin(th)))
    d.polygon(pts, fill=col + (a,))

def note(d, cx, cy, r, col, a):
    c = col + (a,)
    d.ellipse([cx - r, cy - r * 0.75, cx + r, cy + r * 0.75], fill=c)
    st = max(2, int(r * 0.28))
    d.rectangle([cx + r - st, cy - r * 3.2, cx + r, cy], fill=c)
    d.polygon([(cx + r, cy - r * 3.2), (cx + r * 2.2, cy - r * 2.3), (cx + r * 2.2, cy - r * 1.7), (cx + r, cy - r * 2.5)], fill=c)

def particle_layer(t):
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    fade_in = ease_io((t - 1.2) / 1.0); fade_out = 1 - ease_io((t - (DUR - 1.4)) / 0.8)
    gf = fade_in * fade_out
    for p in parts:
        ph = (p['y0'] + t * p['spd']) % 1.0
        y = 1180 - ph * 850
        x = p['x'] + p['sway'] * math.sin(t * 1.3 + p['ph'])
        a = int(200 * gf * math.sin(ph * math.pi))
        if a <= 2: continue
        X, Y, R = x * s, y * s, p['size'] * s
        c = p['col']
        if p['kind'] == 'dot': d.ellipse([X - R * .5, Y - R * .5, X + R * .5, Y + R * .5], fill=c + (a,))
        elif p['kind'] == 'ring': d.ellipse([X - R, Y - R, X + R, Y + R], outline=c + (a,), width=max(2, S(3)))
        elif p['kind'] == 'star': star(d, X, Y, R * (1 + .25 * math.sin(t * 5 + p['ph'])), c, a)
        else: note(d, X, Y, R * .7, c, a)
    # confetti burst from title line at 1.7s
    tb = t - 1.7
    if 0 <= tb < 2.6:
        a0 = 1 - ease_io((tb - 1.4) / 1.2)
        for b in burst:
            x = 820 + math.cos(b['ang']) * b['v'] * tb
            y = 330 + math.sin(b['ang']) * b['v'] * tb * 0.6 + 380 * tb * tb
            r = b['size'] * s; X, Y = x * s, y * s
            rot = b['rot'] + b['vr'] * tb
            dx, dy = math.cos(rot) * r, math.sin(rot) * r * 0.5
            d.polygon([(X - dx, Y - dy), (X + dy, Y - dx), (X + dx, Y + dy), (X - dy, Y + dx)], fill=b['col'] + (int(230 * a0),))
    arr = np.asarray(ov, np.float32)
    return arr[..., :3], arr[..., 3] / 255

# ---------- text lines (base coords) ----------
LINES = [  # x0, y0, x1, y1, start, dur
    (326, 50, 1062, 120, 0.55, 0.65),
    (322, 132, 1302, 234, 0.80, 0.80),
    (322, 252, 1400, 324, 1.10, 0.80),
]

def render(fr, t):
    global BG, YEL
    f = fr.astype(np.float32)
    BG = np.median(f[S(470):S(500), S(900):S(1100)].reshape(-1, 3), axis=0)
    YEL = np.median(f[S(30):S(60), S(20):S(60)].reshape(-1, 3), axis=0)
    lum_min = f.min(axis=2)
    bgmask = np.clip((lum_min - 236) / 10, 0, 1)       # effects sit "behind" art: only on white bg

    # 1) stage spotlight beams (pale warm light on white bg)
    b = beams(t) * 0.32 * ease_io((t - 0.6) / 1.0) * (1 - ease_io((t - (DUR - 1.2)) / 0.8))
    k = (b * bgmask)[..., None]
    f = f * (1 - k) + np.array([255, 214, 110], np.float32) * k

    # 2) particles / notes / confetti, behind art
    pc, pa = particle_layer(t)
    pa = (pa * bgmask)[..., None]
    f = f * (1 - pa) + pc * pa

    # 3) text wipe-in with yellow leading bar
    for (x0, y0, x1, y1, st, du) in LINES:
        p = ease_out((t - st) / du)
        if p >= 1: continue
        X0, Y0, X1, Y1 = S(x0), S(y0), S(x1), S(y1)
        edge = X0 + int((X1 - X0 + S(30)) * p)
        if edge < X1:
            f[Y0:Y1, max(edge, X0):X1] = BG
        bw = S(14)
        if p > 0:
            f[Y0:Y1, max(X0, edge - bw):min(X1 + S(30), edge)] = YEL

    # 4) date underline grows + pulse
    up = ease_out((t - 1.9) / 0.6) * (1 - ease_io((t - (DUR - 1.0)) / 0.5))
    if up > 0:
        x0, x1 = S(855), S(855 + 540 * up)
        th = S(7 + 2 * math.sin(t * 4))
        y = S(330)
        f[y:y + th, x0:x1] = f[y:y + th, x0:x1] * 0.15 + YEL * 0.85

    # 5) glint sweep across GUMF and title (only lightens dark letter pixels)
    for tg in (2.6, 7.2):
        g = (t - tg) / 0.9
        if 0 <= g <= 1:
            pos = -300 + g * 2600
            band = np.exp(-((U - pos) / 55) ** 2)
            dark = np.clip((90 - f.max(axis=2)) / 60, 0, 1)
            region = (yb < 560) & (xb > 320)
            kk = (band * dark * region * 0.55)[..., None]
            f = f * (1 - kk) + np.array([255, 236, 170], np.float32) * kk

    # 6) GUMF heartbeat: soft yellow halo pulse around GUMF block on beat
    beat = max(0.0, math.sin(2 * math.pi * t / 2.0)) ** 8
    if beat > 0.01:
        sh = (f.max(axis=2) < 60) & (xb > 1300) & (yb < 560)
        sh_img = Image.fromarray((sh * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
        sh_img = sh_img.resize((W // 8, H // 8), Image.BILINEAR).filter(ImageFilter.GaussianBlur(3)).resize((W, H), Image.BILINEAR)
        halo = np.asarray(sh_img, np.float32) / 255 * bgmask * beat * 0.5
        f = f * (1 - halo[..., None]) + YEL * halo[..., None]

    # 7) intro reveal / outro cover: diagonal yellow + black stripe wipe (loop-seamless)
    span = 2048 + 1152 * 0.55
    if t < 0.8:
        p = ease_io(t / 0.8); pos = -250 + p * (span + 500)
        cover = U > pos
        stripe = (U > pos) & (U < pos + 70)
        f[cover] = YEL; f[stripe] = BLK
    elif t > DUR - 0.8:
        p = ease_io((t - (DUR - 0.8)) / 0.8); pos = -250 + p * (span + 500)
        cover = U < pos
        stripe = (U < pos) & (U > pos - 70)
        f[cover] = YEL; f[stripe] = BLK
    return np.clip(f, 0, 255).astype(np.uint8)

preview = [float(a) for a in sys.argv[3:]]
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = None
if not preview:
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', probe[2],
                            '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
                            '-movflags', '+faststart', dst], stdin=subprocess.PIPE)
want = {int(round(p * FPS)) for p in preview}
i = 0
while True:
    raw = dec.stdout.read(W * H * 3)
    if len(raw) < W * H * 3: break
    t = i / FPS
    if preview:
        if i in want:
            out = render(np.frombuffer(raw, np.uint8).reshape(H, W, 3), t)
            Image.fromarray(out).resize((1024, 576)).save(f'{dst}_{t:.2f}.jpg', quality=88)
    else:
        enc.stdin.write(render(np.frombuffer(raw, np.uint8).reshape(H, W, 3), t).tobytes())
        if i % 48 == 0: print(f'{dst}: frame {i}/{NF}', flush=True)
    i += 1
if enc: enc.stdin.close(); enc.wait()
dec.wait()
