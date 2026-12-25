"""Builds the avatar model for the web prototype from character.py.

    python build.py <output folder> [triangles]

Writes avatar.bin (vertices, morphs, bones) and avatar.json (what is where in the file).
"""
import sys, json, time, os, numpy as np, torch, fast_simplification
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from skimage.measure import marching_cubes
from concurrent.futures import ThreadPoolExecutor
from sdf import *
import character as C

T0 = time.time()
torch.set_num_threads(1)      # the work is split over threads below
def log(*a): print("%5.1fs" % (time.time() - T0), *a, flush=True)

@torch.no_grad()
def dist(p, P, step=400000):
    with torch.no_grad():         # threads do not inherit the decorator
        p = np.asarray(p, np.float32); return np.concatenate([C.character(torch.from_numpy(p[i:i + step]), P).numpy() for i in range(0, len(p), step)])
def normals(p, P, e=.0005):
    g = np.stack([dist(p + np.eye(3)[k] * e, P) - dist(p - np.eye(3)[k] * e, P) for k in range(3)], -1)
    l = np.linalg.norm(g, axis=1, keepdims=True); return g / (l + 1e-12), l[:, 0] / (2 * e)
def project(p, P, n=4, limit=.004):
    """Move points onto the surface."""
    for _ in range(n):
        d = dist(p, P); g, l = normals(p, P); p = p - g * np.clip(d / np.clip(l, .5, 3), -limit, limit)[:, None]
    return p

def smoothstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Magnifier:
    """Meshing happens in a space where the head, and most of all eyes and mouth, are enlarged: more triangles where they show."""
    def __init__(self):
        self.y = np.linspace(-.05, 1.75, 6000)
        self.s = 1 + 1.2 * smoothstep(1.44, 1.49, self.y) + 1.8 * smoothstep(1.555, 1.567, self.y) * (1 - smoothstep(1.588, 1.602, self.y)) + .8 * smoothstep(1.480, 1.488, self.y) * (1 - smoothstep(1.516, 1.524, self.y))
        self.Y = np.concatenate([[0], np.cumsum((self.s[1:] + self.s[:-1]) / 2 * np.diff(self.y))]) - .05
    def big(self, p): q = p * np.interp(p[:, 1], self.y, self.s)[:, None]; q[:, 1] = np.interp(p[:, 1], self.y, self.Y); return q
    def real(self, q): y = np.interp(q[:, 1], self.Y, self.y); p = q / np.interp(y, self.y, self.s)[:, None]; p[:, 1] = y; return p
    def scale(self, q): return np.interp(q[:, 1], self.Y, self.s)

def surface(P, M, h=.0020, B=16):
    """Marching cubes in the magnified space, only in the blocks the surface passes through."""
    lo = np.array([-.44, -.02, -.52]); hi = np.array([.44, M.Y[np.searchsorted(M.y, 1.715)], .52])
    s = h * B; n = np.ceil((hi - lo) / s).astype(int)
    c = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing="ij"), -1).reshape(-1, 3); mid = lo + (c + .5) * s
    keep = np.abs(dist(M.real(mid), P)) * M.scale(mid) < s * np.where(mid[:, 1] > M.Y[np.searchsorted(M.y, 1.43)], 3.2, 1.6)
    c = c[keep]; log("blocks", len(c))
    o = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing="ij"), -1).reshape(-1, 3) * h
    def part(i):
        cc = lo + c[i:i + 60] * s; out = []
        d = dist(M.real((cc[:, None] + o[None]).reshape(-1, 3)), P).reshape(-1, B + 1, B + 1, B + 1)
        for j in range(len(cc)):
            if d[j].min() < 0 < d[j].max(): v, f, _, _ = marching_cubes(d[j], 0.); out.append((v * h + cc[j], f))
        return out
    V, F, k = [], [], 0
    with ThreadPoolExecutor(6) as ex:
        for out in ex.map(part, range(0, len(c), 60)):
            for v, f in out: V.append(v); F.append(f + k); k += len(v)
    V, F = np.concatenate(V), np.concatenate(F)
    key = np.round((V - lo) / (h * 1e-3)).astype(np.int64)                 # weld the block borders
    _, a, inv = np.unique(key @ np.array([1, 4000003, 4000003 * 4000037]), return_index=True, return_inverse=True)
    V, F = V[a], inv.reshape(-1)[F]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return V, F

def largest(V, F):
    from scipy.sparse.csgraph import connected_components
    _, l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (len(V),) * 2), False)
    k = np.bincount(l).argmax(); m = l == k; idx = np.cumsum(m) - 1
    return V[m], idx[F[m[F[:, 0]]]]

def arm_t(p, P):
    """How far along the arm a point is, and whether it belongs to it at all."""
    q = p.copy(); q[:, 0] = np.abs(q[:, 0]); S, E, W = C.arm_joints(P)
    def seg(a, b): ba = b - a; t = ((q - a) @ ba) / (ba @ ba); return t, np.linalg.norm(q - a - np.clip(t, 0, 1)[:, None] * ba, axis=1)
    return q, S, E, W, seg

def warp(p, P0, P1):
    """Carry points of one body to roughly the same place on another, so projection only has little left to do."""
    out = p.copy(); sx = np.sign(p[:, 0]); sx[sx == 0] = 1
    q, S0, E0, W0, seg = arm_t(p, P0); S1, E1, W1 = C.arm_joints(P1)
    _, H0 = C.hand_frame(P0); _, H1 = C.hand_frame(P1); k = (1 + .10 * P1["male"]) / (1 + .10 * P0["male"])
    tu, du = seg(S0, E0); tf, df = seg(E0, W0); th, dh = seg(W0, W0 - H0[1] * .2); dh = dh * (1 - .5 * smoothstep(.200, .212, q[:, 0]))      # the thumb reaches far from the hand's axis
    w = np.minimum(np.minimum(du, df), dh); w = 1 - smoothstep(.050, .085, w); w *= smoothstep(.115, .165, q[:, 0])
    a = S1 - S0; b = E1 - E0; c = W1 - W0
    t = np.clip(tu, 0, 1)[:, None]; mv = a * (1 - t) + b * t
    t = np.clip(tf, 0, 1)[:, None]; mv = np.where((tf > 0)[:, None], b * (1 - t) + c * t, mv)
    hd = ((q - W0) @ H0.T) * k @ H1 + W1 - q; t = smoothstep(-.1, .06, th)[:, None]; mv = np.where((th > -.1)[:, None], mv * (1 - t) + hd * t, mv)
    q = q + mv * w[:, None]
    # face: lids scale around the eye, lips around the mouth, nose follows its tip
    c0, r0 = C.eye(P0); c1, r1 = C.eye(P1); d = np.linalg.norm((q - c0) / [1.25, 1, 1], axis=1); w = (1 - smoothstep(.0175, .036, d))[:, None]
    x = (q[:, 0] - c0[0]) / C.lids(torch.zeros(1), P0)[2]
    q = q + ((q - c0) * (r1 / r0 - 1) + (c1 - c0) + np.stack([0 * x, .0016 * (P1["eye_tilt"] - P0["eye_tilt"]) * np.clip(x, -1.1, 1.1), 0 * x], -1)) * w
    m0, m1 = C.mouth(P0), C.mouth(P1); f = (q[:, 2] > .04) * (1 - smoothstep(.012, .024, np.abs(q[:, 1] - m0["y"]))) * (1 - smoothstep(.026, .045, q[:, 0]))
    q[:, 0] += q[:, 0] * (m1["hw"] / m0["hw"] - 1) * f
    q[:, 1] += (q[:, 1] - m0["y"]) * ((m1["full"] / m0["full"]) ** .7 - 1) * f * .9
    g = (1 - smoothstep(.012, .030, np.linalg.norm(q - [0, 1.535, .088], axis=1)))
    q[:, 1] += -.003 * (P1["nose_l"] - P0["nose_l"]) * g; q[:, 2] += .003 * (P1["nose_l"] - P0["nose_l"]) * g
    q[:, 0] += np.interp(q[:, 1], C.LEG_Y, C.leg_axis(P1) - C.leg_axis(P0)) * (1 - smoothstep(.86, .93, q[:, 1])) * smoothstep(.0, .035, q[:, 0])      # legs a little further apart or closer
    out[:] = q; out[:, 0] *= sx
    return out

BONES = ["root", "spine", "chest", "neck", "head", "armL", "foreL", "handL", "armR", "foreR", "handR", "legL", "legR"]
def skin(V, G, P):
    """Bone weights: smooth hand-overs along the body."""
    y = V[:, 1]; W = np.zeros((len(V), len(BONES)))
    q, S, E, Wr, seg = arm_t(V, P); _, H = C.hand_frame(P)
    tu, du = seg(S, E); tf, df = seg(E, Wr); th, dh = seg(Wr, Wr - H[1] * .2); dh = dh * (1 - .5 * smoothstep(.200, .212, q[:, 0]))
    arm = 1 - smoothstep(.052, .080, np.minimum(np.minimum(du, df), dh)); out = q[:, 0] - (S[0] - .036 + np.clip(S[1] - y, 0, .08) * .25)
    arm *= smoothstep(0, .045, out); arm[y > 1.46] = 0; arm[y < .6] = 0
    fore = smoothstep(-.16, .14, tf) * (tu > .5); hd = smoothstep(-.12, .10, th) * (tf > .5)
    chest = smoothstep(1.02, 1.22, y); spine = smoothstep(.92, 1.08, y); neck = smoothstep(1.40, 1.46, y); face = smoothstep(1.450, 1.482, y + np.clip(V[:, 2], 0, .1) * .5)
    body = np.zeros_like(W); body[:, 0] = 1
    for i, w in ((1, spine), (2, chest), (3, neck), (4, face)): body *= (1 - w)[:, None]; body[:, i] += w
    leg = (1 - smoothstep(.72, .92, y)) * (arm < .5)
    side = smoothstep(-.012, .012, V[:, 0])
    body[:, 11] += body[:, 0] * leg * side; body[:, 12] += body[:, 0] * leg * (1 - side); body[:, 0] *= 1 - leg
    for s, k in ((1, 5), (-1, 8)):
        m = V[:, 0] * s > 0; a = np.zeros_like(W); a[:, k] = (1 - fore); a[:, k + 1] = fore * (1 - hd); a[:, k + 2] = fore * hd
        W[m] = (body * (1 - arm)[:, None] + a * arm[:, None])[m]
    W[V[:, 0] == 0] = body[V[:, 0] == 0]
    e = np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]); M = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(V),) * 2).tocsr(); M = M.multiply(1 / np.asarray(M.sum(1))).tocsr()
    rigid = (y > 1.50)[:, None] | (hd > .98)[:, None]
    for _ in range(40): W = np.where(rigid, W, .4 * W + .6 * (M @ W))
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True)
    return i.astype(np.uint8), w

def base_mesh(P0, tris):
    """The resting figure. CACHE=<folder> keeps it between runs while character.py stays the same."""
    import hashlib; cache = os.environ.get("CACHE"); key = cache and "%s/base-%s.npz" % (cache, hashlib.sha1(open(C.__file__, "rb").read() + b"%d" % tris).hexdigest()[:12])
    if key and os.path.exists(key): z = np.load(key); log("base from cache"); return [z[k] for k in ("A", "N", "G", "ao")]
    Mg = Magnifier(); V, F = largest(*surface(P0, Mg)); log("surface", len(V), len(F))
    A, G = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_count=tris, agg=3)
    A = Mg.real(np.asarray(A, float)); G = np.asarray(G, np.int64); A, G = largest(A, G); log("simplified", len(A), len(G))
    # even the triangles out a little along the surface, then put every vertex exactly on it
    for _ in range(3):
        e = np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]); M = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(A),) * 2).tocsr()
        avg = (M @ A) / np.asarray(M.sum(1)); n, _ = normals(A, P0); d = avg - A; d -= n * (d * n).sum(1, keepdims=True)
        lid = np.linalg.norm(np.abs(A) * [1, 1, 1] - C.EYE, axis=1) < .026
        A = project(A + d * np.where(lid, .0, .35)[:, None], P0, 2)
    A = project(A, P0, 3); N, _ = normals(A, P0)
    e = np.cross(A[G[:, 1]] - A[G[:, 0]], A[G[:, 2]] - A[G[:, 0]]); flip = (e * N[G].mean(1)).sum(1) < 0
    if flip.mean() > .5: G = G[:, ::-1]; flip = ~flip
    log("vertices on the surface, max distance %.5f, flipped %d" % (np.abs(dist(A, P0)).max(), flip.sum()))
    ao = np.ones(len(A))
    for s, k in ((.006, .22), (.016, .25), (.040, .25), (.09, .20)): ao -= k * np.clip((s - dist(A + N * s, P0)) / s, 0, 1)
    if key: np.savez(key, A=A, N=N, G=G, ao=ao)
    return A, N, G, ao

RANGE = dict(male=(1,), weight=(-1, 1, 3), muscle=(1,))      # slider ends; weight bends at 1, because a very full figure is not twice a full one
MEN = ("weight", "muscle", "bust")                           # sliders that act differently on a man: they get a correction on top
def main(out, tris=70000):
    P0 = dict(C.DEFAULTS); PM = {**P0, "male": 1.}
    A, N, G, ao = base_mesh(P0, tris); ji, jw = skin(A, G, P0)
    def move(Q, P, k, v):
        """The body P with one slider at v, starting from its vertices Q."""
        P1 = {**P, k: v}; n = 7 if k == "male" else 1 + int(np.ceil(abs(v) / .34)) if k in ("weight", "belly") else 2; a = P
        s = (np.abs(dist(Q, P1) - dist(Q, P)) > 1e-7) | (np.abs(warp(Q, P, P1) - Q).max(1) > 1e-7); q = Q[s]                 # only what the slider reaches
        for x in np.linspace(P[k], v, n)[1:]: b = {**P, k: x}; q = project(warp(q, a, b), b, 3 if n > 2 else 5, .004 if k == "male" else .008); a = b      # a long way is walked in small steps
        r = Q.copy(); r[s] = project(q, P1, 2, .004); return r, s, P1
    def one(k):
        D = []
        for v in RANGE.get(k, (-1, 1)): q, s, P1 = move(A, P0, k, v); nn = N.copy(); nn[s], _ = normals(q[s], P1); D.append(dict(name=k, at=v, dp=q - A, dn=nn - N, P=P1))
        log("morph", k, "largest move %.1f mm" % (1000 * max(np.abs(d["dp"]).max() for d in D))); return D
    def man(kv):
        k, v = kv; q, s, P1 = move(M0, PM, k, v); nn = NM.copy(); nn[s], _ = normals(q[s], P1); return dict(name="male*" + k, at=v, dp=q - M0, dn=nn - NM, P=None)
    keys = [] if os.environ.get("QUICK") else os.environ.get("ONLY", "").split() or list(C.DEFAULTS); morphs = []
    with ThreadPoolExecutor(6) as ex:
        for D in ex.map(one, keys): morphs += D
        m = [x for x in morphs if x["name"] == "male"]
        if m:
            M0 = A + m[0]["dp"]; NM = N + m[0]["dn"]
            for c in ex.map(man, [(k, v) for k in MEN if k in keys for v in RANGE.get(k, (-1, 1))]):
                f = next(x for x in morphs if "male*" + x["name"] == c["name"] and x["at"] == c["at"]); c["dp"] = c["dp"] - f["dp"]; c["dn"] = c["dn"] - f["dn"]; morphs.append(c)
        log("corrections for the male body")
    write(out, P0, A, N, G, ao, ji, jw, morphs)

def bytes_sum(w):
    """Weights as bytes that add up to exactly 255: the GPU does not normalise them, and 1/255 of 1.7 m is 7 mm."""
    q = np.round(w * 255).astype(int); q[np.arange(len(q)), q.argmax(1)] += 255 - q.sum(1); return q.astype(np.uint8)

def moved(P, P0):
    """How far a slider carries the shoulder, elbow and wrist."""
    if P is None: return {}
    d = {k: (np.array(b) - a).round(5).tolist() for k, a, b in zip(("armL", "foreL", "handL"), C.arm_joints(P0), C.arm_joints(P))}; return d if any(any(v) for v in d.values()) else {}

def write(out, P0, A, N, G, ao, ji, jw, morphs):
    blob, man = [], {}
    def add(name, a, **kw):
        a = np.ascontiguousarray(a); off = sum(len(b) for b in blob); b = a.tobytes(); blob.append(b + b"\0" * (-len(b) % 4))
        man[name] = dict(offset=off, count=int(a.size), type=a.dtype.name, **kw)
    add("position", A.astype(np.float32)); add("normal", np.round(N * 127).astype(np.int8)); add("index", G.astype(np.uint32 if len(A) > 65535 else np.uint16))
    add("ao", np.round(np.clip(ao, 0, 1) * 255).astype(np.uint8)); add("bone", ji); add("weight", bytes_sum(jw))
    ms = []
    for m in morphs:
        l = np.abs(m["dp"]).max(1) > 5e-5; idx = np.flatnonzero(l); s = max(np.abs(m["dp"]).max(), 1e-6); big = s > .012; q = 32767 if big else 127
        n = "%s:%g" % (m["name"], m["at"])
        add(n + ":i", idx.astype(np.uint32 if len(A) > 65535 else np.uint16)); add(n + ":p", np.round(m["dp"][idx] / s * q).astype(np.int16 if big else np.int8)); add(n + ":n", np.round(np.clip(m["dn"][idx], -2, 2) * 63).astype(np.int8))
        ms.append(dict(name=m["name"], at=m["at"], scale=float(s / q), key=n, **({"joints": j} if (j := moved(m["P"], P0)) else {})))
    S, E, W = C.arm_joints(P0); Hw, H = C.hand_frame(P0)
    joints = dict(root=[0, .95, 0], spine=[0, 1.02, -.01], chest=[0, 1.18, -.02], neck=[0, 1.43, -.03], head=[0, 1.49, -.012], armL=S.tolist(), foreL=E.tolist(), handL=W.tolist(), legL=[.088, .90, 0])
    for a, b in (("armL", "armR"), ("foreL", "foreR"), ("handL", "handR"), ("legL", "legR")): joints[b] = [-joints[a][0]] + list(joints[a][1:])
    nails = []
    for P in (P0, {**P0, "male": 1.}):
        L = []
        for i, (pts, r) in enumerate(C.fingers(P)):
            ax = pts[3] - pts[2]; ax /= np.linalg.norm(ax); back = C.hand_frame(P)[1][0] if i < 4 else C.hand_frame(P)[1] .T @ np.array([.75, 0, .66])
            back = back - ax * (back @ ax); back /= np.linalg.norm(back); L.append(dict(tip=pts[3].tolist(), axis=ax.tolist(), up=back.tolist(), r=float(r[3])))
        nails.append(L)
    ec, er = C.eye(P0)
    json.dump(dict(vertices=len(A), arrays=man, morphs=ms, bones=BONES, joints=joints, nails=nails, eye=dict(centre=ec.tolist(), r=float(er), k=C.EYE_K), mouth=C.mouth(P0)), open(out + "/avatar.json", "w"), separators=(",", ":"))
    open(out + "/avatar.bin", "wb").write(b"".join(blob)); log("written %.2f MB" % (sum(map(len, blob)) / 1e6))

if __name__ == "__main__": main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 70000)
