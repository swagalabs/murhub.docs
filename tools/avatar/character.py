"""The Morfana avatar: an original stylised adult figure, defined entirely by the numbers below."""
import numpy as np, torch
from sdf import *

DEFAULTS = dict(male=0., weight=0., muscle=0., bust=0., waist=0., hips=0., glutes=0., shoulders=0., legs=0., arms=0.,
                face_w=0., jaw=0., chin=0., cheek=0., eye_size=0., eye_tilt=0., nose_w=0., nose_l=0., nose_b=0., lips=0., mouth_w=0.)

def mixv(a, b, t): return [x + (y - x) * t for x, y in zip(a, b)]

# ---------------------------------------------------------------- arm skeleton
def arm_joints(P):
    m = P["male"]; s = .016 * P["shoulders"] + .031 * m
    S = np.array([.160 + s + .004 * m, 1.367 + .011 * m, -.018])
    E = S + np.array([.070 - .004 * m, -.257 - .005 * m, -.012])
    W = E + np.array([.040, -.226, .046])
    return S, E, W

def hand_frame(P):
    S, E, W = arm_joints(P)
    a = (W - E) / np.linalg.norm(W - E)
    a = a + np.array([-.10, 0, .03]); a /= np.linalg.norm(a)
    return W, frame(-a, [.12, 0, 1])      # y up the arm, z to the thumb, x away from the body (back of the hand)

def fingers(P):
    """Joint chains (4 points, 4 radii) in world space; index..little, then thumb."""
    W, F = hand_frame(P); k = 1 + .10 * P["male"]; g = 1 + .14 * P["male"]
    def w(v): return W + (np.array(v) * k) @ F
    out = []
    #        z on knuckles, y knuckle, length, curl, spread
    for z, y, L, c, sp in [(.0265, -.084, .069, .20, .05), (.0085, -.088, .076, .24, .012), (-.0090, -.085, .071, .29, -.025), (-.0255, -.077, .056, .35, -.075)]:
        q = np.array([-.001, y, z]); ang = .10 + c * .35; pts = [q]
        for part, turn in [(.46, 0), (.30, c * 1.25), (.24, c * .9)]:
            ang += turn
            q = q + L * part * np.array([-np.sin(ang), -np.cos(ang), sp * np.cos(ang)])
            pts.append(q)
        r = (.0082 if L > .06 else .0070) * g
        out.append((np.array([w(v) for v in pts]), [r * 1.06, r, r * .93, r * .80]))
    th = [(-.006, -.022, .026), (-.015, -.050, .0450), (-.0190, -.0755, .0560), (-.0195, -.0980, .0605)]
    out.append((np.array([w(v) for v in th]), [.0135 * g, .0104 * g, .0094 * g, .0078 * g]))
    return out

def toes():
    out = []
    for i, (x, z, r) in enumerate([(.0585, .158, .0115), (.0765, .160, .0082), (.0905, .153, .0077), (.1030, .143, .0072), (.1140, .130, .0068)]):
        out.append((np.array([[x + .002, .0165, z - .040], [x, .0135 if i else .0140, z]]), r))
    return out

# ---------------------------------------------------------------- body
def torso(q, P):
    m, wt, mu = P["male"], P["weight"], P["muscle"]; fat = wt
    ys = [.775, .82, .87, .92, .97, 1.02, 1.08, 1.14, 1.20, 1.26, 1.32, 1.37, 1.41, 1.45]
    w = mixv([.105, .140, .160, .163, .152, .131, .1135, .1165, .1265, .1345, .1365, .122, .082, .050],
             [.098, .124, .138, .143, .141, .136, .1325, .1400, .1550, .1690, .1720, .155, .098, .058], m)
    f = mixv([.052, .072, .083, .087, .087, .082, .0755, .0790, .0850, .0870, .0780, .060, .035, .020],
             [.052, .072, .083, .088, .090, .088, .0860, .0920, .1010, .1040, .0920, .068, .040, .022], m)
    b = mixv([.060, .080, .088, .088, .080, .068, .0600, .0670, .0810, .0930, .0970, .090, .076, .064],
             [.060, .078, .086, .087, .081, .074, .0720, .0800, .0940, .1060, .1100, .101, .084, .068], m)
    Y = np.array(ys)
    gw = lambda c, s: np.exp(-((Y - c) / s) ** 2)
    w = np.array(w) + .012 * P["waist"] * gw(1.08, .06) + .016 * P["hips"] * gw(.90, .075) + .010 * P["shoulders"] * gw(1.33, .08) + fat * (.034 * gw(1.03, .13) + .016 * gw(1.25, .12) + .010 * gw(.90, .08))
    f = np.array(f) + .010 * P["waist"] * gw(1.06, .06) + fat * (.050 * gw(1.01, .105) + .012 * gw(1.25, .1))
    b = np.array(b) + fat * .020 * gw(1.05, .2)
    n = 2.25
    d = loft(q, ys, w, w, f, b, n=n, cap=.02)
    return d

def body(p, P):
    m, wt, mu = P["male"], P["weight"], P["muscle"]
    q = p.clone(); q[:, 0] = (q[:, 0] ** 2 + .003 ** 2).sqrt()      # rounded |x|: symmetric without a crease
    r = q.clone(); r[:, 0] = -r[:, 0]                 # the mirrored side, for forms that meet at the middle
    d = torso(q, P)
    S, E, W = arm_joints(P)
    g = 1 + .16 * m + .10 * mu + .25 * wt + .12 * P["arms"]
    # neck and shoulder girdle
    nr = .0415 + .013 * m + .007 * wt + .003 * mu
    d = smin(d, cone(q, [0, 1.385, -.034], [0, 1.50, -.014], nr + .006, nr), .035)
    d = smin(d, cone(q, [.022, 1.446 + .012 * m, -.036], [S[0] - .034, S[1] + .010 + .004 * m, -.026], .022 + .008 * m, .024 + .009 * m + .004 * mu), .045)
    d = smin(d, cone(q, [.016, 1.402, .026 + .004 * m], [S[0] - .012, S[1] + .030, .000], .0060, .0070), .022)      # collarbone
    # back: shoulder blades, spine groove
    d = smin(d, ellipsoid(q, [.080 + .008 * m, 1.300, -.056 - .012 * m], [.036, .058, .022]), .070)
    d = d + .0022 * torch.exp(-(q[:, 0] / .012) ** 2) * torch.exp(-((q[:, 1] - 1.16) / .13) ** 4) * (q[:, 2] < 0)
    # chest
    br = (1 - m) * (.0505 + .013 * P["bust"] + .005 * wt)
    if m < .999:
        c = [.066, 1.222 - .004 * P["bust"], .0585 + .010 * P["bust"]]
        bre = ellipsoid(q, c, [br * 1.00, br * 1.03, br * .98 + 1e-4])
        bre = smin(bre, cone(q, [.086, 1.315, .050], [.070, 1.235, .070], .018, .040 * (.35 + .65 * (1 - m))), .045)
        d = smin(d, bre + .035 * m, .022 + .02 * m)
    pec = smin(ellipsoid(q, [.072 + .004 * m, 1.262 + .004 * m, .066 + .017 * m], [.068, .044, .030 - .002 * m]), cone(q, [.095, 1.290, .066], [S[0] - .018, 1.335, .020], .028, .022) + .06 * (1 - m), .035)
    d = smin(d, pec + .034 * (1 - m) - .004 * mu * m, .045 - .024 * m)
    d = d + .0016 * m * torch.exp(-(q[:, 0] / .009) ** 2) * torch.exp(-((q[:, 1] - 1.262) / .045) ** 2) * (q[:, 2] > 0)
    # stomach: a soft centre line and navel
    ab = .0010 + .0018 * mu + .0010 * m
    d = d + ab * torch.exp(-(q[:, 0] / .010) ** 2) * torch.exp(-((q[:, 1] - 1.11) / .085) ** 2) * (q[:, 2] > 0)
    d = d - (.0012 + .003 * mu) * torch.exp(-((q[:, 0] - .036) / .022) ** 2) * torch.exp(-((q[:, 1] - 1.10) / .08) ** 2) * (q[:, 2] > 0)
    if m + mu > 0:                                    # rows of the stomach and the line down to the hips
        rows = sum(torch.exp(-((q[:, 1] - c) / .0100) ** 2) for c in (1.152, 1.108, 1.066)); front = (q[:, 2] > .02)
        d = d + (.0004 * m + .0012 * mu) * rows * torch.exp(-((q[:, 0] - .026) / .024) ** 2) * front
        d = d + (.0009 * m + .0014 * mu) * torch.exp(-((q[:, 0] - .070 + .10 * (1.10 - q[:, 1]).clamp(min=0)) / .014) ** 2) * torch.exp(-((q[:, 1] - 1.09) / .085) ** 4) * front
        d = d + (.0010 * m + .0010 * mu) * torch.exp(-(((q[:, 1] - .955) - (q[:, 0] - .070) * .95) / .015) ** 2) * torch.exp(-((q[:, 0] - .088) / .032) ** 2) * front
    nz = .086 + .012 * P["waist"] * .5 + .050 * wt + .005 * m
    d = smax(d, -ellipsoid(q, [0, 1.030, nz], [.0042, .0062, .010]), .008)
    # glutes, both sides so the cleft is soft
    gl = .012 * P["glutes"] + .010 * wt
    gr = [.074 - .004 * m, .076 + gl * .4, .062 + gl - .006 * m]
    gc = [.068, .888 + .002 * P["glutes"], -.056 - gl * .7]
    glu = smin(ellipsoid(q, gc, gr), ellipsoid(r, gc, gr), .010)
    d = smin(d, glu, .032)
    # legs
    d2 = leg(q, P); d = smin(d, smin(d2, leg(r, P), .014), .050)
    d = smin(d, foot(q, P), .020)
    # arms
    d = smin(d, ellipsoid(q, S + np.array([-.002, -.018, .002]), [(.041 * g), .054 + .004 * m, .044 * g]), .030)
    Fu = frame(S - E, [0, 0, 1]); L = np.linalg.norm(S - E)
    u = local(q, E, Fu)
    ys = np.array([-.02, .15, .35, .55, .75, .95]) * L
    ra = np.array([.0310, .0315, .0345, .0370, .0385, .0385]) * g
    d = smin(d, loft(u, ys, ra * .96, ra * .92, ra * (1.05 + .10 * mu), ra * (1.05 + .08 * mu), cap=.04), .032)
    Ff = frame(E - W, [0, 0, 1]); L = np.linalg.norm(E - W)
    u = local(q, W, Ff)
    ys = np.array([-.05, .04, .20, .42, .66, .86, 1.04]) * L
    ra = np.array([.0205, .0200, .0225, .0285, .0335, .0335, .0300]) * (1 + (g - 1) * .8)
    fl = np.array([.80, .78, .84, .94, 1, 1, 1.])
    d = smin(d, loft(u, ys, ra * fl, ra * fl, ra * 1.10, ra * 1.08, cap=.03), .026)
    d = smin(d, hand(q, P), .012)
    return d

def leg(q, P):
    m, wt, mu = P["male"], P["weight"], P["muscle"]
    ys = [.030, .075, .12, .20, .29, .35, .42, .475, .53, .61, .70, .78, .85, .93, 1.00]
    cx = [.0830, .0830, .0835, .0850, .0865, .0870, .0870, .0865, .0865, .0870, .0880, .0890, .0900, .0860, .080]
    cz = [-.026, -.026, -.024, -.018, -.013, -.010, -.004, .000, .002, .003, .003, .002, .000, -.004, -.006]
    k = 1 + .19 * wt + .07 * P["legs"]
    out = np.array([.0275, .0270, .0275, .0350, .0465, .0480, .0430, .0425, .0480, .0590, .0700, .0775, .0800, .0640, .030])
    inn = np.array([.0280, .0275, .0275, .0345, .0450, .0470, .0420, .0425, .0480, .0600, .0715, .0800, .0830, .0620, .030])
    fr = np.array([.0330, .0300, .0290, .0330, .0385, .0400, .0410, .0445, .0490, .0590, .0700, .0780, .0790, .0600, .030])
    bk = np.array([.0330, .0310, .0330, .0430, .0580, .0600, .0500, .0410, .0460, .0580, .0690, .0760, .0780, .0600, .030])
    mus = 1 + mu * np.array([0, 0, .02, .06, .10, .08, .03, .02, .05, .08, .08, .05, .02, 0, 0]) + m * np.array([.08, .08, .08, .07, .05, .04, .06, .07, .05, .02, 0, -.02, -.04, -.03, 0])
    thick = 1 + (k - 1) * np.array([.1, .1, .2, .4, .6, .6, .6, .7, .9, 1, 1, 1, 1, 1, 1])
    f = mus * thick
    d = loft(q, ys, out * f + .010 * P["hips"] * np.exp(-((np.array(ys) - .85) / .10) ** 2), inn * np.minimum(f, 1.03), fr * f, bk * f, cx, cz, n=2.0, cap=.02)
    d = smin(d, ellipsoid(q, [.0865, .488, .030], [.020, .030, .018]), .030)       # kneecap
    d = smin(d, ellipsoid(q, [.0560, .084, -.022], [.0085, .012, .012]), .014)     # ankle bones
    d = smin(d, ellipsoid(q, [.1090, .076, -.028], [.0080, .012, .011]), .014)
    return d

def foot(q, P):
    k = 1 + .10 * P["male"]
    c = np.array([.083, 0, -.02])
    v = (q - T(c)) / k + T(c); v = v.clone(); v[:, 1] = q[:, 1] / (1 + .05 * P["male"])
    a = .12; s, co = np.sin(a), np.cos(a)
    x, z = v[:, 0] - .083, v[:, 2] + .02
    v = torch.stack([x * co - z * s + .083, v[:, 1], x * s + z * co - .02], -1)
    d = ellipsoid(v, [.083, .030, -.046], [.0285, .034, .030])
    d = smin(d, cone(v, [.083, .068, -.018], [.0820, .030, .078], .030, .0180), .030)
    d = smin(d, ellipsoid(v, [.0860, .0190, .098], [.0420, .0190, .040]), .026)
    d = smin(d, cone(v, [.0990, .020, -.02], [.1040, .018, .070], .020, .019), .025)
    t = None
    for (pts, r) in toes():
        e = cone(v, pts[0], pts[1], r * .95, r)
        t = e if t is None else smin(t, e, .0025)
    d = smin(d, t, .012)
    d = smax(d, -cone(v, [.062, -.006, .005], [.064, -.004, .040], .013, .012), .02)   # arch
    return smax(d, .0015 - v[:, 1], .008) * .95

def hand(q, P):
    W, F = hand_frame(P); k = 1 + .10 * P["male"]; g = 1 + .14 * P["male"]
    u = local(q, W, F) / k
    ys = [-.094, -.080, -.060, -.040, -.018, .004, .020]
    th = np.array([.0085, .0105, .0118, .0128, .0140, .0160, .0170]) * g / k
    d = loft(u, ys, th * .95, th, np.array([.0335, .0360, .0355, .0330, .0270, .0215, .0205]), np.array([.0310, .0340, .0335, .0310, .0255, .0205, .0205]), n=2.5, cap=.012) * k
    fs = fingers(P); al = None
    for pts, r in fs[:4]:
        e = None
        for i in range(3):
            c = cone(q, pts[i], pts[i + 1], r[i], r[i + 1]); e = c if e is None else smin(e, c, .003)
        al = e if al is None else smin(al, e, .0022)
    d = smin(d, al, .009)
    pts, r = fs[4]; e = None
    for i in range(3):
        c = cone(q, pts[i], pts[i + 1], r[i], r[i + 1]); e = c if e is None else smin(e, c, .006)
    d = smin(d, e, .0025 + .0135 * torch.clamp((u[:, 1] + .062) / .036, 0, 1) if torch.is_tensor(u) else .016)      # the tip stays free of the palm
    return d

# ---------------------------------------------------------------- head
EYE = np.array([.0307, 1.5770, .0585]); EYE_R = .0177
def eye(P): return EYE + np.array([.0012 * P["face_w"] + .0006 * P["male"], 0, -.001 * P["male"]]), EYE_R * (1 + .10 * P["eye_size"] - .03 * P["male"])

def lids(x, P):
    """Upper and lower lid edge (height above the eye centre) over x measured from the eye centre, outwards."""
    s = 1 + .10 * P["eye_size"] - .02 * P["male"]; hw = .0181 * s
    t = torch.clamp(x / hw, -1, 1); a = 1 - t * t
    tilt = (.0021 + .0016 * P["eye_tilt"]) * t
    up = (.0089 - .0016 * P["male"]) * s * a ** .62 * (1 + .10 * t) + tilt
    lo = -.0055 * s * a ** .75 * (1 + .16 * t) + tilt
    return up, lo, hw

def mouth(P):
    return dict(y=1.5030, hw=.0228 * (1 + .14 * P["mouth_w"] + .06 * P["male"]), full=1 + .28 * P["lips"] - .20 * P["male"])

def head(p, P):
    m = P["male"]
    q = p.clone(); q[:, 0] = (q[:, 0] ** 2 + .0022 ** 2).sqrt()
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    ys = np.array([1.460, 1.466, 1.476, 1.490, 1.510, 1.532, 1.555, 1.578, 1.602, 1.628, 1.650, 1.662])
    w = mixv([.012, .0205, .0305, .0392, .0482, .0555, .0618, .0680, .0715, .0735, .0705, .0670],
             [.018, .0300, .0410, .0500, .0570, .0630, .0682, .0712, .0732, .0750, .0715, .0680], m)
    f = [.052, .0630, .0690, .0710, .0735, .0755, .0765, .0770, .0795, .0790, .0710, .0650]
    b = [-.020, -.0080, .0060, .0260, .0560, .0820, .0960, .1020, .1040, .1010, .0920, .0860]
    w = np.array(w) * (1 + .055 * P["face_w"] + .045 * P["weight"] * np.exp(-((ys - 1.515) / .035) ** 2)) + .0050 * P["jaw"] * np.exp(-((ys - 1.495) / .020) ** 2)
    f = np.array(f) + .0040 * (P["chin"] + .5 * m) * np.exp(-((ys - 1.468) / .012) ** 2)
    cz = np.zeros_like(ys); cz[:5] = [.030, .026, .020, .010, 0]
    f = f - cz; b = np.maximum(np.array(b) + cz, [.010, .016, .024, .036] + [.05] * 8)
    d = loft(q, ys, w, w, f, b, cz=cz, n=2.12, cap=.03)
    d = smin(d, superellipsoid(q, [0, 1.612, -.0115], [.0736, .0835, .0915], 2.35), .030)
    # jaw line back to the ear, full cheeks
    jx = .0425 + .010 * m + .005 * P["jaw"]
    d = smin(d, cone(q, [.010, 1.4745, .0560], [jx, 1.5160, .0080], .0110 + .003 * m, .0120 + .004 * m), .030)
    d = smin(d, ellipsoid(q, [0, 1.4730 - .002 * P["chin"], .0600 + .003 * P["chin"] + .002 * m], [.0140 + .006 * m, .0120, .0125]), .018)
    ck = .0024 * P["cheek"]
    d = smin(d, ellipsoid(q, [.0320, 1.5320, .0440], [.0235, .0260, .0258]), .030)
    d = smin(d, ellipsoid(q, [.0400, 1.5470, .0480 + ck - .001 * m], [.0218, .0170, .0205]), .030)
    d = smin(d, cone(q, [.012, 1.5990, .0705 + .004 * m], [.044, 1.6025, .0560 + .003 * m], .0070, .0070), .026)
    # eye sockets
    ec, er = eye(P)
    d = smax(d, -ellipsoid(q, ec + np.array([-.002, .0015, .0280]), [.0215, .0130, .0125]), .018)
    # nose
    nb, nl, nw = P["nose_b"], P["nose_l"], P["nose_w"]
    tip = np.array([0, 1.5385 - .0030 * nl, .0910 + .0030 * nl + .0020 * m])
    d = smin(d, cone(q, [0, 1.5880, .0715 + .0030 * nb + .003 * m], tip + np.array([0, .0045, -.0040]), .0043 + .0015 * m, .0055 + .0013 * m), .015)
    d = smin(d, ellipsoid(q, tip, [.0066 + .0012 * nw + .0022 * m, .0062 + .0006 * m, .0070 + .0006 * m]), .009)
    d = smin(d, cone(q, tip + np.array([0, -.0045, -.0040]), [0, 1.5255, .0765], .0034, .0040), .008)          # columella
    d = smin(d, ellipsoid(q, tip + np.array([.0072 + .0026 * nw + .0022 * m, -.0028, -.0105]), [.0042 + .0008 * nw + .0010 * m, .0046 + .0004 * m, .0076]), .008)
    d = smax(d, -ellipsoid(q, tip + np.array([.0045 + .0014 * nw + .0010 * m, -.0084, -.0078]), [.0021 + .0005 * nw, .0020, .0042]), .003)
    # mouth
    M = mouth(P); my, hw, full = M["y"], M["hw"], M["full"]
    d = smin(d, ellipsoid(q, [0, my + .001, .0580], [.0280, .0190, .0190]), .020)
    def arc(t): return .0790 - .0135 * t ** 2.0
    def lip(pts, rad, back):
        o = None
        for i in range(len(pts) - 1):
            (ax, ay), (bx, by) = pts[i], pts[i + 1]
            c = cone(q, [ax, my + ay * (.55 + .45 * full), arc(ax / .0228) + back[i]], [bx, my + by * (.55 + .45 * full), arc(bx / .0228) + back[i + 1]], rad[i] * full ** .8, rad[i + 1] * full ** .8)
            o = c if o is None else smin(o, c, .003)
        return o
    k = hw / .0228
    up = lip([(0, .0046), (.0050 * k, .0056), (.0115 * k, .0044), (.0180 * k, .0026), (hw, .0016)], [.0045, .0047, .0043, .0033, .0014], [.0012, .0012, .0008, .0002, -.0010])
    lo = lip([(0, -.0060), (.0065 * k, -.0056), (.0140 * k, -.0032), (hw * .97, .0010)], [.0063, .0060, .0046, .0014], [.0002, .0002, .0000, -.0010])
    seam = (1 - .55 * torch.clamp(x / hw, 0, 1) ** 2) * torch.exp(-((y - my - .0002 - .0018 * torch.clamp(x / hw, 0, 1.1) ** 2 + .0010 * torch.exp(-(x / .004) ** 2)) / .0011) ** 2) * torch.sigmoid((hw + .0005 - x) / .0007) * (z > .05)
    d = smin(d, up, .0034); d = smin(d, lo, .0034)
    d = d + .0017 * seam
    d = d + .0008 * torch.exp(-(x / .0030) ** 2) * torch.exp(-((y - my - .0150) / .0045) ** 2) * (z > .05)     # philtrum
    d = d + .0014 * torch.exp(-(x / .014) ** 2) * torch.exp(-((y - my + .0165) / .0045) ** 2) * (z > .05)      # under the lower lip
    d = d + .0008 * torch.exp(-((x - hw - .0018) / .0028) ** 2 - ((y - my) / .0032) ** 2) * (z > .03)
    # eyelids: a thin skin over the eyeball, opened along the lid curves
    e = q - T(ec)
    ball = e.norm(dim=-1)
    up, lo, hw2 = lids(e[:, 0], P)
    d = smin(d, ball - er - .0019, .0055)
    crease = torch.exp(-((e[:, 1] - up - .0046) / .0011) ** 2) * torch.clamp(1 - (e[:, 0] / (hw2 * 1.12)) ** 2, min=0) ** .5 * (e[:, 2] > 0)
    d = d + .0011 * crease
    hole = torch.maximum(torch.maximum(e[:, 1] - up, lo - e[:, 1]), e[:, 0].abs() - hw2) * .8
    hole = torch.maximum(hole, .0 - e[:, 2])
    d = smax(d, -hole, .0012)
    d = torch.maximum(d, -(ball - er - .0002))
    # ears
    Fe = np.array([[.955, .0, .297], [.05, .985, -.165], [-.297, .165, .94]])
    v = local(q, [.0745 + .004 * P["face_w"], 1.5640, -.0120], Fe)
    vy, vz = v[:, 1], v[:, 2]
    ring = ((vy / .0290) ** 2 + (vz / (.0165 + .0040 * torch.clamp(vy / .029, -1, 1))) ** 2 + 1e-9).sqrt()
    earb = smax((ring - 1) * .0170, (v[:, 0]).abs() - .0040, .005)
    earb = smax(earb, -ellipsoid(v, [.0065, .0030, .0010], [.0066, .0170, .0095]), .004)
    earb = smin(earb, ellipsoid(v, [.0020, -.0010, .0120], [.0035, .0060, .0035]), .004)
    d = smin(d, earb, .006)
    return d

def character(p, P=None):
    P = {**DEFAULTS, **(P or {})}
    y = p[:, 1]
    d = torch.full_like(y, 9.)
    hi, lo = y > 1.44, y < 1.56
    both = hi & lo
    if lo.any(): d[lo] = body(p[lo], P)
    if hi.any():
        h = head(p[hi], P)
        k = .016
        d[hi] = torch.where(both[hi], smin(d[hi], h, k), h)
    return d
