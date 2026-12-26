"""Grows the avatar's hairstyles lock by lock over the sculpted head: python hair.py <output folder> [style ...]

Every lock is a path over the head, kept outside the skin by the same distance function that defines the body.
hair/<style>.bin only stores those paths; js/avatar/hair.js turns them into geometry."""
import os, sys, json, time, numpy as np, torch
from scipy.spatial import cKDTree
from sdf import *
import character as C
import build as B

P0 = dict(C.DEFAULTS); K = 26; U = np.linspace(0, 1, K) ** 1.5      # points per lock, closer together near the root where the skull curves
def smooth(a, b, x): return B.smoothstep(a, b, x)
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def hairline(p):
    """Height of the hairline: over the forehead, back at the temples, down in front of the ear, low at the nape. The same line is in materials.js."""
    ax, z = np.abs(p[:, 0]), p[:, 2]; return 1.6365 - .006 * smooth(.022, .050, ax) - .024 * smooth(-.066, -.030, -z) * smooth(.030, .052, ax) - .055 * smooth(-.027, -.010, -z) - .050 * smooth(.010, .045, -z)

def temple(p):
    """Long hair also covers the temples."""
    ax = np.abs(p[:, 0]); return 1.6365 - .0525 * smooth(.022, .078, ax) - .10 * smooth(-.02, .05, -p[:, 2])

def load(out):
    m = json.load(open(out + "/avatar.json")); b = open(out + "/avatar.bin", "rb").read()
    def a(n): d = m["arrays"][n]; return np.frombuffer(b, d["type"], d["count"], d["offset"])
    return dict(pos=a("position").reshape(-1, 3).astype(float), tri=a("index").reshape(-1, 3).astype(int), bone=a("bone").reshape(-1, 4), weight=a("weight").reshape(-1, 4) / 255.)

def roots(body, n, rng, keep=None, extra_front=.18, where=None, line=hairline):
    """Evenly spread points on the scalp, or wherever `where` says."""
    V, F = body["pos"], body["tri"]; c = V[F].mean(1); ok = where(c) if where else (c[:, 1] > line(c)) & (c[:, 1] > 1.505) & ~((np.abs(c[:, 0]) > .0775) & (c[:, 1] < 1.602)); F = F[ok]
    ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); c = V[F].mean(1)
    edge = np.exp(-((c[:, 1] - line(c)) / .006) ** 2) * (c[:, 2] > -.02); ar = ar * (1 + edge * extra_front * 12)
    i = rng.choice(len(F), n * 14, p=ar / ar.sum()); u = rng.random((len(i), 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; T_ = V[F[i]]
    p = T_[:, 0] + (T_[:, 1] - T_[:, 0]) * u[:, :1] + (T_[:, 2] - T_[:, 0]) * u[:, 1:]
    if keep is not None: p = p[keep(p)]
    r = np.sqrt(.052 / n) if where is None else np.sqrt(np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1).sum() * .5 / n) * 1.05; out = []; tree = None                                  # simple dart throwing
    alive = np.ones(len(p), bool); t = cKDTree(p)
    for k in range(len(p)):
        if alive[k]:
            out.append(k); e = np.exp(-((p[k, 1] - line(p[k:k + 1])[0]) / .006) ** 2) * (p[k, 2] > -.02); alive[t.query_ball_point(p[k], r * .72 * (1 - .35 * e))] = False
            if len(out) >= n: break
    return p[out]

class Field:
    """Distance to the body and its direction around head and shoulders, sampled once on a 4 mm grid."""
    def __init__(self, h=.004):
        from scipy.ndimage import map_coordinates; self.map = map_coordinates
        self.lo = np.array([-.32, 1.02, -.26]); n = np.ceil((np.array([.32, 1.80, .26]) - self.lo) / h).astype(int); self.h = h
        g = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing="ij"), -1).reshape(-1, 3) * h + self.lo; torch.set_num_threads(6)
        self.d = B.dist(g, P0).reshape(n); self.g = np.stack(np.gradient(self.d, h), 0)
    def __call__(self, p):
        c = ((p - self.lo) / self.h).T; at = lambda a: self.map(a, c, order=1, mode="nearest"); g = np.stack([at(a) for a in self.g], 1); l = np.linalg.norm(g, axis=1); return at(self.d), g / (l[:, None] + 1e-9), l
FIELD = None

def push(p, off, hug=None):
    """Keep points `off` metres outside the skin; `hug` pulls them down onto that distance."""
    for _ in range(2):
        d, n, l = FIELD(p); d = d / np.clip(l, .6, 2.5); m = np.maximum(off - d, 0)
        if hug is not None: m = m + np.minimum(off - d, 0) * hug
        p = p + n * m[:, None]
    return p, n

def grow(r, L, comb, off, gravity, wave=(0, 1), rng=None, face=True, hug=.8, curl=0., xedge=.0600, fall=0., clump=.0):
    """Follow a direction field from every root. gravity(t): how much the lock simply hangs; off(t, s): distance from the skin at s metres along."""
    n = len(r); path = np.zeros((n, K, 3)); nor = np.zeros((n, K, 3)); p, nn = push(r.copy(), np.full(n, -.0008)); L = np.broadcast_to(L, n)
    path[:, 0] = p; nor[:, 0] = nn; prev = None
    for i in range(1, K):
        t = U[i]; step = L * (U[i] - U[i - 1]); g = gravity(t) if np.ndim(gravity(t)) else np.full(n, gravity(t)); d = comb(p, t, r); d = d - nn * (d * nn).sum(1, keepdims=True) * (1 - g)[:, None]
        d = unit(unit(d) * (1 - g)[:, None] + np.array([0, -1., 0]) * g[:, None])
        if prev is not None: k = np.exp(-step / .030)[:, None] * .75; d = unit(d * (1 - k) + prev * k)
        prev = d; q = p + d * step[:, None]; o = off(t, L * t)
        if fall: q[:, 0] -= np.sign(q[:, 0]) * np.maximum(np.abs(q[:, 0]) - fall, 0) * np.clip(step / .16, 0, .4) * (1 - smooth(1.47, 1.545, q[:, 1]))
        if face:
            m = smooth(1.44, 1.50, q[:, 1]) * (1 - smooth(1.585, 1.63, q[:, 1])); q[:, 2] -= np.maximum(q[:, 2] - .030, 0) * m * np.clip(step / .045, 0, .5)
            q[:, 2] += np.maximum(-.088 - q[:, 2], 0) * (1 - smooth(1.50, 1.57, q[:, 1])) * np.clip(step / .07, 0, .5)          # and close to the nape
        q, nn = push(q, o, hug * np.clip(1 - g * 1.6, 0, 1))
        if face:                                                              # keep the face free
            m = smooth(.010, .035, q[:, 2]) * smooth(1.42, 1.47, q[:, 1]) * (1 - smooth(1.600, 1.632, q[:, 1])); s = np.where(r[:, 0] + 1e-5 >= 0, 1, -1); s = np.where(np.abs(q[:, 0]) > .02, np.sign(q[:, 0]), s)
            q[:, 0] = np.where(np.abs(q[:, 0]) < xedge, q[:, 0] * (1 - m) + s * xedge * m, q[:, 0])
        path[:, i] = q; nor[:, i] = nn; p = q
    ph = r[:, 0] * 14 + r[:, 2] * 9 + (rng.random(n) * 1.2 if rng is not None else 0)
    if clump:                                                                 # neighbours gather into bigger strands
        gi = rng.choice(n, max(8, n // 8), replace=False); f = np.concatenate([path[:, K // 2], path[:, -1] * .6], 1); _, a = cKDTree(f[gi]).query(f); c = gi[a]; k = clump * smooth(.10, .85, U); path = path + (path[c] - path) * k[None, :, None] * np.clip(1.4 - np.linalg.norm(path[c] - path, axis=-1, keepdims=True) / .06, 0, 1)
        ph = ph * .3 + rng.random(n)[c] * 2.2
    if wave[0]:
        T_ = unit(np.gradient(path, axis=1)); S = unit(np.cross(T_, nor)); s = L[:, None] * U[None]; a = wave[0] * smooth(.04, .20, s); f = wave[1] * s * 2 * np.pi + ph[:, None]
        path = path + S * (a * np.sin(f))[..., None] + nor * (a * .7 * (1 + np.cos(f)))[..., None]
    if curl: path = path - nor * (curl * smooth(.6, 1, U))[None, :, None]
    path[:, 2:-1] = .5 * path[:, 2:-1] + .25 * (path[:, 3:] + path[:, 1:-2])
    return path, nor

def onto(p):
    """Project loose points onto the skin."""
    for _ in range(6): d, n, l = FIELD(p); p = p - n * (d / np.clip(l, .5, 3))[:, None]
    return p
def line_roots(rng, n=110, rows=2, part=None, line=hairline):
    """Extra rows of roots along the hairline and, if given, along the parting, so both edges are clean."""
    out = []
    for k in range(rows):
        a = np.linspace(-1.25, 1.25, n); q = np.stack([np.sin(a) * .080, np.full(n, 1.62), -.012 + np.cos(a) * .095], 1); q = onto(q)
        for _ in range(3): q[:, 1] = line(q) + .0015 + .0065 * k + rng.uniform(0, .003, n); q = onto(q)
        out.append(q[(np.abs(q[:, 0]) < .0775) | (q[:, 1] > 1.602)])
    if part is not None:
        m = 52
        for s_ in (1, -1):
            for k in range(3): a = np.linspace(.36, 2.05, m) + rng.uniform(-.01, .01, m); q = onto(np.stack([np.full(m, part + s_ * (.0012 + .004 * k)), 1.60 + .11 * np.sin(a), -.01 + .11 * np.cos(a)], 1)); out.append(q[q[:, 1] > line(q) - .0005])
    return np.concatenate(out)

def part_comb(x0, back=.35, down=.55, front=.10):
    """Hair falls away from a parting at x0; at the front it frames the face, further back it falls backwards."""
    def f(p, t, r):
        s = np.where(r[:, 0] >= x0, 1., -1.); b = 1 - smooth(-.02, .05, r[:, 2]); behind = smooth(.015, .060, -r[:, 2]); near = smooth(.0, .035, np.abs(p[:, 0] - x0)); near = near + (1 - near) * behind
        return np.stack([s * (1 - behind) + np.clip(r[:, 0] / .05, -1.2, 1.2) * .45 * behind, -down * (.15 + .85 * near) - .35 * behind, front + (-.10 - back - front) * b], 1)
    return f

class Style:
    points = K      # points stored per lock; short hair needs fewer
    def __init__(self): self.path, self.nor, self.width, self.tone, self.occ, self.thick = [], [], [], [], [], []
    def add(self, path, nor, width, rng, occ=1., taper=(.15, .25), thick=.35, tone=None, root=.022):
        n = len(path); s = np.concatenate([np.zeros((n, 1)), np.linalg.norm(np.diff(path, axis=1), axis=-1).cumsum(1)], 1); t = s / s[:, -1:]; w = width if np.ndim(width) else np.full(n, width)
        prof = (taper[0] + (1 - taper[0]) * smooth(0, root, s)) * (1 - (1 - taper[1]) * smooth(.55, 1., t)) * np.where(t > .985, .35, 1)
        self.path.append(path); self.nor.append(nor); self.width.append(w[:, None] * prof * rng.uniform(.8, 1.2, (n, 1))); self.tone.append(rng.random(n) if tone is None else tone)
        o = occ if np.ndim(occ) == 2 else np.full((n, K), occ, float); self.occ.append(o); self.thick.append(np.broadcast_to(thick, n).astype(float))
    def pack(self, body, name):
        X = np.concatenate(self.path); N = np.concatenate(self.nor); W = np.concatenate(self.width); O = np.concatenate(self.occ); n = len(X); K = self.points
        if K != X.shape[1]: at = lambda a: a[:, np.round(np.linspace(0, a.shape[1] - 1, K)).astype(int)]; X, N, W, O = at(X), at(N), at(W), at(O)
        flat = X.reshape(-1, 3)
        tr = cKDTree(body["pos"]); _, a = tr.query(flat, k=2); _, r = tr.query(X[:, 0]); r = np.repeat(r, K)
        k = 1 - smooth(1.36, 1.50, flat[:, 1]); ids = np.stack([r, a[:, 0], a[:, 1]], 1); w = np.stack([1 - k, k * .5, k * .5], 1)
        full = np.zeros((len(flat), len(B.BONES)))
        for c in range(4):
            for j in (0, 1): np.add.at(full, (np.arange(len(flat)), body["bone"][a[:, j], c]), body["weight"][a[:, j], c] * .5 * k)
        full[:, 5:] *= .35; full[:, 2] += k - full.sum(1) * 1.; full = np.clip(full, 0, None); full[:, 4] += 1 - k
        full = full.reshape(n, K, -1)
        for _ in range(3): full[:, 1:-1] = .5 * full[:, 1:-1] + .25 * (full[:, 2:] + full[:, :-2])
        full = full.reshape(n * K, -1); full /= full.sum(1, keepdims=True); bi = np.argsort(-full, 1)[:, :4]; bw = np.take_along_axis(full, bi, 1); bw /= bw.sum(1, keepdims=True)
        return dict(name=name, n=n, path=flat, nor=unit(N.reshape(-1, 3)), width=W.reshape(-1), tone=np.concatenate(self.tone), occ=O.reshape(-1), points=K, thick=np.concatenate(self.thick), ids=ids, w=w, bone=bi, bw=bw)

# ------------------------------------------------------------------------------------------------ styles
def loose(body, rng, length, x0=0., n=(200, 330), wave=(0, 1), vol=.012, width=.0150, curl=0., back=.35, grav=(.10, .34), jitter=.07, down=.55, xedge=.0600, front=-.05, fall=.085, clump=.35, layers=.0):
    """Hair that hangs: a lower and an upper layer, plus clean rows at the hairline and the parting."""
    s = Style()
    for layer, cnt in enumerate(n + (0,)):
        r = roots(body, cnt, rng, line=temple) if cnt else line_roots(rng, 84, 2, x0, temple); m = len(r); top = layer > 0
        L = (length(r) if callable(length) else np.full(m, length)) * rng.uniform(1 - jitter, 1 + jitter * .4, m) * (1 - layers * smooth(.0, .06, r[:, 2]) * top); o = .003 + (.45 + .55 * top) * vol; lift = rng.uniform(.55, 1.15, m) * (.85 if layer == 2 else 1); g0 = rng.uniform(-.03, .05, m)
        p, q = grow(r, L, part_comb(x0, back, down, front), lambda t, s: .0022 + o * lift * smooth(0, .060, s), lambda t: smooth(grav[0], grav[1], t + g0), wave, rng, curl=curl, xedge=xedge + .006 * rng.random(m), fall=fall, clump=clump)
        s.add(p, q, width * (1.25 if layer == 0 else .75 if layer == 2 else 1), rng, occ=np.full((m, K), 1. if top else .55), taper=(.50 if layer == 2 else .12, .20), root=.010 if layer == 2 else .022)
    return s

def drop(y):
    """Length that lets every lock end near height y."""
    return lambda r: np.maximum(.035, r[:, 1] - y + .062 * smooth(1.60, 1.70, r[:, 1]) + .012)

def to_tie(body, rng, tie, n=330, vol=.004, width=.0125, over=0.):
    """All hair combed over the head to one point."""
    s = Style(); r = np.concatenate([roots(body, n, rng, extra_front=.1), line_roots(rng, 150, 2)]); d = np.linalg.norm(tie - r, axis=1); m = len(r); path = np.zeros((m, K, 3)); nor = np.zeros((m, K, 3)); p, nn = push(r.copy(), np.full(m, -.0012)); path[:, 0] = p; nor[:, 0] = nn
    for i in range(1, K):
        left = K - i; aim = tie + np.array([0, 1., 0]) * (over * smooth(-.03, .06, r[:, 2]) * smooth(0, 1, left / K))[:, None]; v = aim - p; v = v / left * 1.0; tang = v - nn * (v * nn).sum(1, keepdims=True) * np.clip(left / 5, 0, 1)[None, None]; ln = np.linalg.norm(v, axis=1, keepdims=True) * 1.25; q = p + unit(tang) * ln if left > 1 else np.repeat(tie[None], m, 0) + (p - tie) * .15
        t = i / (K - 1); q, nn = push(q, .002 + vol * smooth(0, .3, t) * np.ones(m), .85 * (1 - smooth(.7, 1., t))); path[:, i] = q; nor[:, i] = nn; p = q
    for _ in range(2): path[:, 1:-1] = .5 * path[:, 1:-1] + .25 * (path[:, 2:] + path[:, :-2])
    s.add(path, nor, width, rng, occ=1., taper=(.10, .45), root=.018); return s

def tail(s, rng, tie, d0, L, n=60, r=.016, spread=.030, wave=(0, 1), width=.016, hang=.5):
    """A bundle that leaves the tie in direction d0 and then hangs."""
    d = unit(np.array(d0, float)); c = [np.array(tie, float) - d * .016]; m = 80; ds = L * 1.1 / m; D = [d]
    for i in range(1, m + 1): g = smooth(0, hang, i / m); v = unit(d * (1 - g) + np.array([0, -1., .02]) * g); c.append(c[-1] + v * ds); D.append(v)
    c, D = np.array(c), np.array(D); ramp = smooth(0, .25, np.linspace(0, 1, m + 1)); q, _ = push(c.copy(), (.006 + spread) * ramp); c = c + (q - c) * ramp[:, None]; sa = np.linspace(0, 1.1, m + 1); at = lambda a, t: np.stack([np.interp(t, sa, a[:, k]) for k in range(3)], -1)
    a = rng.random(n) * 2 * np.pi; o = np.sqrt(rng.random(n)); t = np.linspace(0, 1, K) ** 1.2; tt = t[None] * rng.uniform(.80, 1.08, n)[:, None]; C_, V = at(c, tt), unit(at(D, tt)); u = np.array([1., 0, 0]) * np.ones_like(V); v = unit(np.cross(V, u)); u = np.cross(v, V)
    w = r + (spread - r) * smooth(0, .35, tt) * (1 - .55 * smooth(.6, 1.08, tt)); off = np.cos(a)[:, None, None] * u + np.sin(a)[:, None, None] * v * .8; path = C_ + off * (w * o[:, None])[..., None]; nor = unit(off + 1e-6)
    if wave[0]: f = wave[1] * L * tt * 6.28 + (np.round(a * 1.6) / 1.6)[:, None] * 2; k = wave[0] * smooth(.1, .4, tt); path = path + u * (k * np.sin(f))[..., None] + v * (k * .6 * np.cos(f))[..., None]
    s.add(path, nor, width, rng, occ=np.repeat((.50 + .50 * o)[:, None], K, 1), taper=(.7, .15), thick=.5)
    b = rng.random(26) * 6.28; e = b[:, None] + np.linspace(0, 2.6, K)[None]; h = rng.uniform(-.006, .006, 26); u, v = np.array([1., 0, 0]), unit(np.cross(d, [1., 0, 0])); ring = np.cos(e)[..., None] * u + np.sin(e)[..., None] * v      # a lock wrapped around the tie
    s.add(np.array(tie) + d * .004 + ring * (r + .0055) + (h[:, None] * np.ones((1, K)))[..., None] * d, ring, .009, rng, occ=.8, taper=(.5, .5), thick=.5)

def bun(s, rng, c, R, n=70, width=.013, flat=.85, axis=(0, .6, -.8)):
    """Locks wound around a ball."""
    A = unit(np.array(axis, float)); u = unit(np.cross(A, [1, 0, .02])); v = np.cross(A, u)
    for layer, (k, cnt) in enumerate(((.86, n // 3), (1., n))):
        a = rng.random(cnt) * 2 * np.pi; b = np.arccos(rng.uniform(-.55, .97, cnt)); tw = rng.uniform(1.6, 2.6, cnt); t = np.linspace(0, 1, K); az = a[:, None] + tw[:, None] * t; el = b[:, None] + rng.uniform(-.55, .55, (cnt, 1)) * (t - .5) + .10 * np.sin(az * 3)
        n_ = (np.sin(el)[..., None] * (np.cos(az)[..., None] * u + np.sin(az)[..., None] * v) + np.cos(el)[..., None] * A * flat); s.add(np.array(c) + n_ * R * k * (1 + .05 * rng.random((cnt, 1, 1))), unit(n_), width, rng, occ=.6 if layer == 0 else 1., taper=(.4, .4), thick=.5)

def coils(body, rng, L, n=420, R=.0075, turns=2.6, width=.0085, up=.35, vol=1.):
    """Springy curls standing off the head."""
    s = Style()
    for layer, (cnt, k) in enumerate(((n // 2, .62), (n, 1.))):
        r = roots(body, cnt, rng, extra_front=.05); m = len(r); _, nn = push(r.copy(), np.zeros(m)); d = unit(nn + rng.normal(0, .22, (m, 3)) + [0, up, -.05]); LL = (L(r) if callable(L) else L) * k * rng.uniform(.8, 1.15, m); t = np.linspace(0, 1, K)
        u = unit(np.cross(d, [.1, .2, 1.])); v = np.cross(d, u); a = rng.random((m, 1)) * 6.28 + turns * 2 * np.pi * t * rng.choice([-1, 1], (m, 1)); rad = R * smooth(0, .25, t) * rng.uniform(.8, 1.25, (m, 1)); drop_ = np.array([0, -1, 0]) * ((t ** 2)[None, :, None] * LL[:, None, None] * .25)
        o = np.cos(a)[..., None] * u[:, None] + np.sin(a)[..., None] * v[:, None]; path = r[:, None] + d[:, None] * (t[None] * LL[:, None])[..., None] + o * rad[..., None] + drop_
        s.add(path, unit(o * .8 + d[:, None] * .6), width, rng, occ=(.45 + .55 * smooth(.1, .8, t))[None] * (.7 if layer == 0 else 1.) * np.ones((m, 1)), taper=(.8, .5), thick=.7)
    return s

def ridge(p):
    """Where the long top of a short cut meets the close sides."""
    return 1.650 - .022 * smooth(-.010, .055, p[:, 2])
def short(body, rng, top, side, comb, n=1500, width=.0062, vol=.006, quiff=.0, wave=(0, 1), clump=.5, part=None, line=(-.012, .008), points=12, stand=.0, sides=.0030, jitter=(.80, 1.10), sink=.004, lift=.0016, loose=.05):
    """Short hair from many fine locks: close sides that fade into the skin and a longer top.

    top, side: length; comb: direction field; quiff: how high the front rises; stand: how far the top stands off everywhere;
    line: where sides turn into top, measured from the ridge; sink: tips dive under their neighbours, so the surface stays even."""
    s = Style(); s.points = points
    for layer, cnt in enumerate((n // 2, n)):
        r = np.concatenate([roots(body, cnt, rng, extra_front=.10)] + [line_roots(rng, 150, 2)] * layer)
        if part and layer: z = np.linspace(.070, -.045, 90); r = np.concatenate([r] + [onto(np.stack([np.full(90, part) + o, 1.665 - .02 * smooth(.02, .07, z), z], 1)) for o in (-.0050, -.0018, .0018, .0050)])
        if side < .03: r = r[(r[:, 1] - ridge(r) > line[0]) | (r[:, 1] - hairline(r) > .012 + .008 * rng.random(len(r))) & ((r[:, 2] < .004) | (r[:, 1] > 1.603 + .008 * rng.random(len(r))))]      # below that the fade is painted on the skin
        m = len(r); k = smooth(*line, r[:, 1] - ridge(r)); fade = smooth(-.002, .045, r[:, 1] - hairline(r)); near = .25 + .75 * smooth(0, .024, np.abs(r[:, 0] - part)) if part else np.ones(m); L = (side * (.45 + .55 * fade) * (1 - k) + (top(r) if callable(top) else top) * k) * rng.uniform(*jitter, m) * (.75 if layer == 0 else 1); front = smooth(.0, .060, r[:, 2]) * k; h = rng.uniform(.70, 1.12, m); w0 = rng.normal(0, loose, (m, 3)) * k[:, None]
        def off(t, s): return .0006 + (lift * fade * (1 - k) + (.003 + vol * near * (.5 + .5 * layer) + stand * h) * k) * smooth(0, .018, s) + quiff * near * front * h * np.sin(np.pi * min(1, .10 + t * .85)) ** 1.0 * smooth(0, .014, s)
        p, q = grow(r, L, lambda p, t, r_: comb(p, t, r_) + w0, off, lambda t: smooth(.5, 1.6, t) * (1 - .85 * k), wave, rng, face=False, hug=.75, clump=0); p = p - q * ((sink * k + .0006) [:, None] * smooth(.60, 1., U)[None])[..., None]
        if clump:                                      # tufts on top, the sides stay even
            g = rng.choice(np.flatnonzero(k > .5), max(8, int((k > .5).sum()) // 11), replace=False); a = cKDTree(np.concatenate([p[g, -1], p[g, K // 2]], 1)).query(np.concatenate([p[:, -1], p[:, K // 2]], 1))[1]; c = g[a]; w = clump * smooth(.25, 1., U)[None, :, None] * k[:, None, None]; far = np.linalg.norm(p[c] - p, axis=-1, keepdims=True); p = p + (p[c] - p) * w * np.clip(1.5 - far / .022, 0, 1)
        s.add(p, q, (sides * (.45 + .55 * fade) * (1 - k) + width * k) * (1.25 if layer == 0 else 1), rng, occ=np.full((m, K), .62 if layer == 0 else 1.), taper=(.45, .10), thick=.12 + .23 * k, tone=.5 + (rng.random(m) - .5) * (.18 + .27 * k), root=.006)
    return s

def chin(p, kind="full"):
    """Where a beard grows. The same outline is in materials.js (beard())."""
    ax, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; lip = (p[:, 0] / .0275) ** 2 + ((y - 1.5030) / .0132) ** 2 > 1
    top = 1.5075 + .95 * np.maximum(ax - .0290, 0); low = 1.4540 + .55 * np.maximum(.035 - z, 0); jaw = (y < top) & (y > low) & (z > -.0060) & (y > 1.44)
    lash = (y > 1.5130) & (y < 1.5275 - .30 * np.maximum(ax - .012, 0)) & (ax < .0300) & (z > .055)
    return lip & (lash if kind == "moustache" else jaw | lash)

def beard(body, rng, L, n=1500, width=.0050, vol=.004, kind="full", hang=.5):
    """A beard: locks that lie along the jaw and hang off the chin; the moustache is combed outwards."""
    s = Style(); s.points = 7 if L < .012 else 9
    for layer, cnt in enumerate((n // 2, n)):
        r = roots(body, cnt, rng, extra_front=0, where=lambda c: chin(c, kind)); m = len(r); lash = (r[:, 1] > 1.5120) & (np.abs(r[:, 0]) < .031) & (r[:, 2] > .055); side = np.sign(r[:, 0]) + (r[:, 0] == 0)
        edge = smooth(0, .016, 1.5075 + .95 * np.maximum(np.abs(r[:, 0]) - .0290, 0) - r[:, 1]); edge = np.where(lash, 1, edge); front = smooth(.02, .06, r[:, 2]) * (1 - smooth(1.480, 1.500, r[:, 1]))
        ln = np.where(lash, np.minimum(L, .013 if kind != "moustache" else .017), L * (.30 + .45 * edge + .45 * front)) * rng.uniform(.75, 1.1, m)
        def comb(p, t, r_): return np.where(lash[:, None], np.stack([side * 1.0, np.full(m, -.55 - .5 * t), np.zeros(m)], 1), np.stack([side * .10, np.full(m, -1.), np.full(m, -.10) + .25 * front], 1))
        p, q = grow(r, ln, comb, lambda t, s_: .0008 + vol * edge * rng.uniform(.6, 1.1) * smooth(0, .010, s_), lambda t: hang * smooth(.2, 1., t) * front, (0, 1), rng, face=False, hug=.6)
        s.add(p, q, width * (.55 + .45 * edge), rng, occ=.6 if layer == 0 else 1., taper=(.5, .15), thick=.5, tone=.5 + (rng.random(m) - .5) * .6, root=.004)
    return s

def sweep(x=0., z=0., y=-.2, side=0., part=None):
    """Top hair goes one way, side hair back and down; beyond a parting the top follows the sides."""
    def f(p, t, r):
        k = smooth(-.014, .006, r[:, 1] - ridge(r)); s = np.sign(r[:, 0]); k = (k * (1 - smooth(-.0008, .0008, (r[:, 0] - part) * np.sign(part))) if part else k)[:, None]; a = np.stack([np.full(len(p), x) + s * side, np.full(len(p), y), np.full(len(p), z)], 1); c = smooth(.035, .080, -r[:, 2])[:, None] * (z > -.5); a = a * (1 - c) + np.array([x * .4, -.5, -.9]) * c; b = np.stack([s * .1, np.full(len(p), -1.) + .7 * smooth(.02, .06, r[:, 2]), np.full(len(p), -.55) - .6 * smooth(.02, .06, r[:, 2])], 1); return a * k + b * (1 - k)
    return f

def styles(body):
    R = lambda k: np.random.default_rng(k)
    def long_straight(): return loose(body, R(1), drop(1.17), x0=0., wave=(.0010, 4), vol=.010, curl=.006, clump=.22)
    def long_waves(): return loose(body, R(2), drop(1.15), x0=.020, wave=(.0105, 6.5), vol=.017, fall=.095, clump=.6)
    def curls_long(): return loose(body, R(3), drop(1.23), x0=-.018, wave=(.0165, 9.), vol=.026, width=.0140, n=(260, 420), jitter=.20, fall=.105, clump=.85)
    def lob(): return loose(body, R(4), drop(1.400), x0=-.020, wave=(.0070, 8.5), vol=.015, curl=.008, fall=.085, clump=.5)
    def bob(): return loose(body, R(5), drop(1.468), x0=.0, wave=(.0006, 6), vol=.014, curl=.018, jitter=.02, fall=.070, xedge=.0570, clump=.15)
    def ponytail():
        tie = np.array([0, 1.668, -.112]); s = to_tie(body, R(6), tie); tail(s, R(61), tie + [0, .004, -.004], [0, .55, -1], .43, n=90, r=.012, spread=.030, wave=(.006, 5), width=.0165, hang=.34); return s
    def bun_high():
        c = np.array([0, 1.7120, -.066]); s = to_tie(body, R(7), np.array([0, 1.690, -.058])); bun(s, R(71), c, .036, axis=(0, .85, -.5)); return s
    def bun_low():
        c = np.array([0, 1.545, -.128]); s = to_tie(body, R(8), np.array([0, 1.552, -.108]), vol=.007, over=.30); bun(s, R(81), c, .033, axis=(0, .05, -1)); return s
    def pixie(): return short(body, R(9), .092, .040, sweep(x=.85, z=.50, y=-.05, part=-.046), vol=.012, quiff=.008, width=.0072, clump=.40, part=-.046, loose=.03, sides=.0062, points=14, line=(-.050, -.010), lift=.005, sink=.003)
    def afro(): return coils(body, R(10), .062)
    def crop(): return short(body, R(11), lambda r: .032 + .022 * smooth(-.02, .06, r[:, 2]) - .014 * np.exp(-((r[:, 2] + .058) / .016) ** 2), .016, sweep(z=.95, y=.0), vol=.009, stand=.006, quiff=.006, width=.0075, clump=.72, loose=.22, sink=.001)
    def side_part(): return short(body, R(12), .088, .018, sweep(x=-.95, z=-.30, y=.10, part=.046), vol=.010, quiff=.016, width=.0085, clump=.30, part=.046, points=14, loose=.02)
    def slick(): return short(body, R(13), .125, .026, sweep(z=-1., y=.05), vol=.007, quiff=.012, width=.0085, clump=.28, points=14)
    def quiff(): return short(body, R(14), lambda r: .060 + .030 * smooth(-.02, .06, r[:, 2]), .016, sweep(x=.16, z=-.62, y=.55), vol=.010, quiff=.030, width=.0085, clump=.45, points=14)
    def curls_short():
        s = coils(body, R(15), lambda r: .008 + .030 * smooth(1.606, 1.640, r[:, 1]), n=620, R=.0066, turns=2.2, width=.0070, up=.30); s.points = 18; return s
    return dict(long_straight=long_straight, long_waves=long_waves, curls_long=curls_long, lob=lob, bob=bob, ponytail=ponytail, bun_high=bun_high, bun_low=bun_low, pixie=pixie, afro=afro, crop=crop, side_part=side_part, slick=slick, quiff=quiff, curls_short=curls_short,
                beard_short=lambda: beard(body, R(20), .0080, n=2300, vol=.0018, width=.0036), beard_full=lambda: beard(body, R(21), .0260, n=1700, vol=.0060, width=.0056), beard_moustache=lambda: beard(body, R(22), .017, n=300, vol=.0030, width=.0042, kind="moustache"))

def main(out, only):
    global FIELD; t0 = time.time(); body = load(out); FIELD = Field(); print("%5.1fs field" % (time.time() - t0)); os.makedirs(out + "/hair", exist_ok=True)
    from concurrent.futures import ThreadPoolExecutor
    def one(kv):
        d = kv[1]().pack(body, kv[0]); n = kv[0]; lo, hi = d["path"].min(0), d["path"].max(0); arrays, blob, off = {}, [], 0
        for k, a in dict(path=np.round((d["path"] - lo) / (hi - lo) * 65535).astype(np.uint16), nor=np.round(d["nor"] * 127).astype(np.int8), width=np.round(np.clip(d["width"] / .04, 0, 1) * 255).astype(np.uint8), tone=np.round(d["tone"] * 255).astype(np.uint8),
                         occ=np.round(np.clip(d["occ"], 0, 1) * 255).astype(np.uint8), thick=np.round(d["thick"] * 255).astype(np.uint8), ids=d["ids"].astype(np.uint16), w=np.round(d["w"] * 255).astype(np.uint8), bone=d["bone"].astype(np.uint8), bw=B.bytes_sum(d["bw"])).items():
            b = np.ascontiguousarray(a).tobytes(); arrays[k] = dict(offset=off, count=int(a.size), type=a.dtype.name); b += b"\0" * (-len(b) % 4); blob.append(b); off += len(b)
        json.dump(dict(points=d["points"], locks=d["n"], lo=lo.tolist(), hi=hi.tolist(), arrays=arrays), open(out + "/hair/%s.json" % n, "w"), separators=(",", ":")); open(out + "/hair/%s.bin" % n, "wb").write(b"".join(blob))
        print("%5.1fs %s: %d locks, %.0f KB" % (time.time() - t0, n, d["n"], off / 1e3), flush=True)
    with ThreadPoolExecutor(6) as ex: list(ex.map(one, [kv for kv in styles(body).items() if not only or kv[0] in only]))
if __name__ == "__main__": main(sys.argv[1], sys.argv[2:])
