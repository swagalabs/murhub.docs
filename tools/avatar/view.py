"""Quick sphere-traced previews of the sculpt: python view.py out.png view[,view] key=value ..."""
import sys, numpy as np, torch, time
from PIL import Image
from sdf import *
import character as C
torch.set_num_threads(3)

VIEWS = dict(front=(0, .86, 1.86, 0), side=(90, .86, 1.86, 0), back=(180, .86, 1.86, 0), q=(35, .86, 1.86, 0),
             face=(0, 1.585, .30, 0), face34=(35, 1.585, .30, 0), faceside=(90, 1.585, .30, 0), hand=(60, .80, .32, .27), handout=(110, .80, .32, .27), feet=(35, .08, .40, 0), torso=(20, 1.15, .85, 0), torso3=(50, 1.15, .85, 0), backq=(150, 1.0, .9, 0), back2=(180, 1.15, .85, 0), legs=(20, .55, .9, 0))

@torch.no_grad()
def render(view, P, H=860, W=None):
    yaw, cy, h, cx = VIEWS[view]; W = W or (H if view[:4] in ("face", "hand", "feet", "back", "tors", "legs") and view != "back" else int(H * .52))
    a = np.radians(yaw); f = np.array([-np.sin(a), 0, -np.cos(a)]); r = np.array([np.cos(a), 0, -np.sin(a)]); u = np.array([0, 1., 0])
    o = np.array([cx, cy, 0]) - f * 4.
    ii, jj = np.meshgrid((np.arange(W) + .5) / H - W / H / 2, .5 - (np.arange(H) + .5) / H)
    tgt = np.array([cx, cy, 0]) + ii[..., None] * h * r + jj[..., None] * h * u
    D = (tgt - o).reshape(-1, 3); D /= np.linalg.norm(D, axis=1, keepdims=True)
    O = T(o)
    def trace(D, start):
        t = start.clone(); act = torch.arange(len(D), device=DEV); hit = torch.zeros(len(D), dtype=torch.bool, device=DEV); near = torch.full((len(D),), 9., device=DEV)
        for i in range(90):
            if len(act) == 0: break
            d = C.character(O + D[act] * t[act, None], P); near[act] = torch.minimum(near[act], d)
            t[act] += d * .8
            done = d < .00025; hit[act[done]] = True
            act = act[(~done) & (t[act] < 4.5)]
        return t, hit, near
    # a coarse pass finds where the figure is, so that the empty background costs nothing
    g = 8; Dg = T(D.reshape(H, W, 3)[g // 2::g, g // 2::g].reshape(-1, 3)); _, _, near = trace(Dg, torch.full((len(Dg),), 3.55, device=DEV))
    near = near.numpy().reshape(len(range(g // 2, H, g)), -1); close = np.repeat(np.repeat(near < h / H * g * 1.5, g, 0), g, 1); close = np.pad(close, ((0, max(0, H - close.shape[0])), (0, max(0, W - close.shape[1]))), mode="edge")[:H, :W].reshape(-1)
    D = T(D); idx = torch.from_numpy(np.flatnonzero(close)); t = torch.full((len(D),), 9., device=DEV); hit = torch.zeros(len(D), dtype=torch.bool, device=DEV)
    t[idx], hit[idx], _ = trace(D[idx], torch.full((len(idx),), 3.55, device=DEV))
    p = (O + D * t[:, None])[hit]
    e = .0006; g = []
    for k in range(3):
        s = torch.zeros(3, device=DEV); s[k] = e
        g.append(C.character(p + s, P) - C.character(p - s, P))
    n = torch.stack(g, -1); n = n / (n.norm(dim=-1, keepdim=True) + 1e-9)
    ao = 1.
    for s, k in ((.008, .35), (.025, .3), (.06, .25)):
        ao = ao - k * torch.clamp((s - C.character(p + n * s, P)) / s, 0, 1)
    v = -D[hit]
    def L(x): x = np.array(x[0] * r + x[1] * u - x[2] * f); return T(x / np.linalg.norm(x))
    key = torch.clamp(n @ L((-.55, .65, .8)) * .85 + .15, min=0); fill = torch.clamp(n @ L((.9, .1, .5)), min=0); rim = torch.clamp(1 - (n * v).sum(-1), 0, 1) ** 3
    base = torch.tensor([.93, .72, .61], device=DEV)
    # colour hints
    col = base.expand(len(p), 3).clone()
    c = col * (key[:, None] * torch.tensor([.86, .82, .78], device=DEV) + fill[:, None] * torch.tensor([.16, .18, .24], device=DEV) + .20) * ao[:, None].clamp(.15, 1) ** .8 + rim[:, None] * .10
    img = torch.ones(len(D), 3, device=DEV) * torch.tensor([.96, .94, .92], device=DEV)
    img[hit] = c
    # eyeballs
    if view.startswith("face"):
        Pp = {**C.DEFAULTS, **P}; ec, er = C.eye(Pp)
        for sx in (1, -1):
            cc = T(ec * np.array([sx, 1, 1])); oc = O - cc; b = (D * oc).sum(-1); q = b * b - (oc @ oc - er * er)
            ok = q > 0; te = -b - q.clamp(min=0).sqrt(); vis = ok & (te < t + (~hit) * 9)
            pe = (O + D * te[:, None])[vis]; ne = (pe - cc) / er
            rr = (ne[:, :2] - T([-.02 * sx, 0.02])).norm(dim=-1)
            ce = torch.where((rr < .56)[:, None], torch.where((rr < .24)[:, None], T([.03, .02, .02]), T([.30, .18, .10])), T([.95, .93, .91]))
            hl = ((ne - T([-.25, .32, .91])).norm(dim=-1) < .14)[:, None]
            img[vis] = torch.where(hl, T([1., 1, 1]), ce * (.55 + .45 * torch.clamp(ne[:, 1] * -.6 + .9, 0, 1))[:, None])
    return (img.clamp(0, 1) ** .92 * 255).byte().cpu().numpy().reshape(H, W, 3)

if __name__ == "__main__":
    P = {k: float(v) for k, v in (a.split("=") for a in sys.argv[3:])}
    t0 = time.time(); H = int(P.pop("H", 860))
    ims = [render(v, P, H) for v in sys.argv[2].split(",")]
    Image.fromarray(np.concatenate(ims, 1)).save(sys.argv[1]); print("%.1fs" % (time.time() - t0), [i.shape for i in ims])
