"""Signed-distance building blocks for the avatar sculpt. Metres, y up, z forward, x to the avatar's left."""
import numpy as np, torch
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d

DEV = "cpu"      # the point sets change size all the time, which makes the GPU recompile on every call
_T = {}
def T(v):
    """Constant as a tensor on the device; cached, because the sculpt asks for the same ones on every step."""
    if torch.is_tensor(v): return v
    a = np.asarray(v, dtype=np.float32); k = (a.shape, a.tobytes())
    if k not in _T:
        if len(_T) > 20000: _T.clear()
        _T[k] = torch.as_tensor(a.copy(), device=DEV)
    return _T[k]

def smin(a, b, k):
    h = torch.clamp(k - (a - b).abs(), min=0) / k
    return torch.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)

def ellipsoid(p, c, r):
    q = p - T(c); r = T(r)
    k0 = (q / r).norm(dim=-1); k1 = (q / (r * r)).norm(dim=-1)
    return k0 * (k0 - 1) / (k1 + 1e-6)

def superellipsoid(p, c, r, n):
    q = p - T(c); rho = (((q / T(r)).abs() + 1e-6) ** n).sum(-1) ** (1 / n)
    return (rho - 1) * q.norm(dim=-1) / (rho + 1e-3)

def sphere(p, c, r): return (p - T(c)).norm(dim=-1) - r

def cone(p, a, b, ra, rb):
    """Capsule whose radius changes smoothly from ra to rb."""
    a, b = T(a), T(b); ba = b - a
    h = torch.clamp(((p - a) @ ba) / (ba @ ba), 0, 1)
    return (p - a - h[:, None] * ba).norm(dim=-1) - (ra + (rb - ra) * h)

_C = {}
def Curve(x, y):
    k = (np.asarray(x, np.float32).tobytes(), np.asarray(y, np.float32).tobytes())
    if k not in _C:
        if len(_C) > 20000: _C.clear()
        _C[k] = _Curve(x, y)
    return _C[k]

class _Curve:
    """Smooth profile through control points, as a lookup table."""
    N = 512
    def __init__(self, x, y):
        self.lo, self.hi = float(x[0]), float(x[-1])
        t = PchipInterpolator(x, y)(np.linspace(self.lo, self.hi, self.N))
        self.t = T(gaussian_filter1d(t, self.N * .022, mode="nearest"))      # no visible bands at the control points
    def __call__(self, v):
        u = torch.clamp((v - self.lo) / (self.hi - self.lo), 0, 1) * (self.N - 1)
        i = torch.clamp(u.floor().long(), max=self.N - 2)
        f = u - i
        return self.t[i] * (1 - f) + self.t[i + 1] * f

def loft(p, ys, out, inn, front, back, cx=None, cz=None, n=2.0, cap=.01):
    """Tube along y: separate radii to +x, -x, +z, -z around a centre line, all as profiles over y."""
    y = p[:, 1]
    x = p[:, 0] - (Curve(ys, cx)(y) if cx is not None else 0)
    z = p[:, 2] - (Curve(ys, cz)(y) if cz is not None else 0)
    rx = torch.where(x > 0, Curve(ys, out)(y), Curve(ys, inn)(y))
    rz = torch.where(z > 0, Curve(ys, front)(y), Curve(ys, back)(y))
    e = 1e-6
    rho = (((x / rx).abs() + e) ** n + ((z / rz).abs() + e) ** n) ** (1 / n)
    d = (rho - 1) * torch.clamp((x * x + z * z + 1e-8).sqrt() / (rho + 1e-3), min=.004)
    return smax(d, torch.maximum(ys[0] - y, y - ys[-1]), cap)

def frame(axis, front):
    """Rows: x (side), y (along axis), z (front) of a local frame."""
    y = np.asarray(axis, float); y = y / np.linalg.norm(y)
    z = np.asarray(front, float); z = z - y * (z @ y); z /= np.linalg.norm(z)
    return np.stack([np.cross(y, z), y, z])
def local(p, o, F): return (p - T(o)) @ T(F).T

def bump(p, c, r):
    """1 at c, falling smoothly to 0 at distance r (r may differ per axis)."""
    q = ((p - T(c)) / T(r)).pow(2).sum(-1)
    return torch.clamp(1 - q, min=0) ** 2
