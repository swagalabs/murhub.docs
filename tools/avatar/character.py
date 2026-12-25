"""The Morfana avatar: an original stylised adult figure, defined entirely by the numbers below."""
import numpy as np, torch
from sdf import *

# Body sliders first, then the ones that only reach the head (see FACE in build.py).
BODY = dict(male=0., weight=0., muscle=0., neck=0., shoulders=0., bust=0., waist=0., belly=0., hips=0., glutes=0., arms=0., forearms=0., legs=0., calves=0.)
HEAD = dict(face_w=0., jaw=0., chin=0., cheek=0., eye_size=0., eye_tilt=0., nose_w=0., nose_l=0., nose_b=0., lips=0., mouth_w=0., ears=0.)
DEFAULTS = {**BODY, **HEAD}

def mix(a, b, t): return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
def S(a, b, x): t = torch.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def G(x, c, s): return torch.exp(-((x - c) / s) ** 2)

# ---------------------------------------------------------------- arm skeleton
def arm_joints(P):
    m = P["male"]; fat = max(P["weight"], 0); s = .015 * P["shoulders"] + .027 * m + .0060 * fat
    J = np.array([.159 + s, 1.367 + .010 * m, -.018])
    E = J + np.array([.066 + .006 * m + .010 * fat, -.257 - .005 * m, -.012])
    W = E + np.array([.040, -.226, .046])
    return J, E, W

def hand_frame(P):
    J, E, W = arm_joints(P)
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
    """The trunk as a tube: half width, front and back over the height, female and male."""
    m, wt = P["male"], P["weight"]; thin, fat = min(wt, 0), max(wt, 0)
    Y = np.array([.795, .825, .87, .92, .97, 1.02, 1.08, 1.14, 1.20, 1.26, 1.32, 1.37, 1.41, 1.45])
    w = mix([.060, .115, .160, .165, .154, .134, .1165, .1190, .1270, .1340, .1340, .118, .078, .048],
            [.060, .108, .145, .149, .146, .1405, .1375, .1435, .1555, .1665, .1690, .150, .094, .056], m)
    f = mix([.030, .062, .083, .088, .088, .083, .0770, .0800, .0850, .0860, .0760, .056, .033, .020],
            [.030, .062, .083, .090, .092, .0915, .0910, .0960, .1010, .1010, .0880, .064, .038, .022], m)
    b = mix([.040, .070, .087, .088, .079, .068, .0615, .0680, .0800, .0905, .0935, .087, .075, .064],
            [.040, .070, .085, .086, .080, .075, .0750, .0830, .0950, .1050, .1080, .100, .084, .068], m)
    gw = lambda c, s: np.exp(-((Y - c) / s) ** 2)
    w = w + .0150 * P["waist"] * gw(1.08, .065) + .0170 * P["hips"] * gw(.89, .085) + .0085 * P["shoulders"] * gw(1.32, .09)
    f = f + .0130 * P["waist"] * gw(1.07, .065) + (.0400 if P["belly"] > 0 else .0130) * P["belly"] * gw(1.045, .075) + .004 * P["hips"] * gw(.90, .08)
    b = b + .0040 * P["waist"] * gw(1.08, .07) + .003 * P["shoulders"] * gw(1.30, .08)
    wide, low = fat - .13 * fat ** 2, .016 * fat      # a very full figure grows forwards more than sideways, and lower
    w = w + thin * (.013 * gw(1.05, .14) + .008 * gw(1.27, .10)) + wide * mix(.026 * gw(1.00, .150) + .015 * gw(1.24, .13) + .020 * gw(.87, .10), .030 * gw(1.04, .155) + .019 * gw(1.23, .13) + .017 * gw(.89, .10), m)
    f = f + thin * .013 * gw(1.03, .12) + fat * mix(.035 * gw(.995, .125 + low) + .013 * gw(1.22, .11), .046 * gw(1.045, .130 + low) + .015 * gw(1.25, .10), m)
    b = b + thin * .006 * gw(1.1, .2) + fat * (.018 * gw(1.05, .2) + .008 * gw(1.33, .08))
    c = m * P["bust"]; w = w + .0100 * c * gw(1.25, .10); f = f + .0090 * c * gw(1.25, .09); b = b + .0070 * c * gw(1.27, .10)      # a man's chest slider moves the whole rib cage
    return loft(q, Y, w, w, f, b, n=2.25, cap=.02)

def relief(q, P):
    """Muscles as gentle heights on the skin of the trunk (metres, outwards)."""
    m, mu, fat = P["male"], P["muscle"], max(P["weight"], 0); x, y, z = q[:, 0], q[:, 1], q[:, 2]; soft = 1 / (1 + 2.2 * fat)      # fat hides what lies under it
    front, back = S(.0, .045, z), S(.0, .045, -z); h = torch.zeros_like(x)
    # chest muscle: a flat plate from the breastbone to the armpit, thickest along its lower edge
    low = 1.2310 + .030 * S(.070, .140, x) + .55 * torch.clamp(x - .105, min=0) - .0075 * G(x, .062, .034)
    plate = S(low - .021 - .012 * fat, low + .034 + .012 * fat, y) * (1 - .35 * S(1.262, 1.300, y)) * (1 - S(1.285, 1.385, y)) * S(-.004, .036, x) * (1 - .30 * S(.060, .110, x)) * (1 - S(.112, .164, x - .22 * (y - 1.27)))
    h = h + plate * front * (m * (.0122 + .0095 * mu + .0060 * P["bust"] + .0025 * fat) + (1 - m) * .0030 * mu)
    # stomach
    d = (.0009 + .0010 * m + .0022 * mu) * soft; h = h - d * G(x, 0, .0085) * G(y, 1.115, .085) * front
    col = S(.000, .018, x) * (1 - S(.034, .064, x))
    pads = sum(G(y, c, .0165) for c in (1.170, 1.126, 1.082)); h = h + (.0002 + .0006 * m + (.0022 + .0014 * m) * mu) * soft * pads * col * front
    h = h - (.0004 + .0012 * m + .0020 * mu) * soft * G(x, .0665 + .10 * (y - 1.09), .012) * torch.exp(-((y - 1.10) / .085) ** 4) * front
    h = h - (.0002 + .0016 * m + .0016 * mu) * soft * G((y - .958) - (x - .072) * .95, 0, .013) * G(x, .090, .030) * front      # line from hip to groin
    for i, c in enumerate((1.232, 1.203, 1.176)): h = h + .0024 * mu * (.35 + .65 * m) * soft * G(y - .45 * (x - .13), c, .0085) * G(x, .132 - .004 * i, .016) * S(.0, .03, z)      # ribs' muscle fingers
    # back: spine groove between two long muscles, shoulder blades, wide back muscle
    h = h - (.0024 + .0012 * m + .0018 * mu) * G(x, 0, .0125 + .003 * mu) * torch.exp(-((y - 1.17) / .17) ** 2) * back
    h = h + (.0012 + .0012 * m + .0028 * mu) * soft * G(x, .031, .017) * G(y, 1.055, .075) * back
    h = h + (.0010 + .0016 * m + .0024 * mu) * G((x - .070) + .16 * (y - 1.30), 0, .024) * G(y, 1.310, .040) * back
    h = h - (.0007 + .0007 * m + .0014 * mu) * soft * G((y - 1.236) - .30 * (x - .07), 0, .017) * G(x, .080, .040) * back
    h = h + (.0040 * m + .0050 * mu * (.4 + .6 * m)) * soft * S(.045, .110, x) * G(y, 1.205, .070) * back
    h = h - .0010 * (1 + m) * G(x, .036, .009) * G(y, .978, .010) * back      # two dimples above the hips
    return h

def body(p, P):
    m, wt, mu = P["male"], P["weight"], P["muscle"]; fat = max(wt, 0)
    q = p.clone(); q[:, 0] = (q[:, 0] ** 2 + .003 ** 2).sqrt()      # rounded |x|: symmetric without a crease
    r = q.clone(); r[:, 0] = -r[:, 0]                 # the mirrored side, for forms that meet at the middle
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    d = torso(q, P)
    J, E, W = arm_joints(P)
    # neck and shoulder girdle
    nr = .0385 + .0140 * m + .0065 * wt + .004 * mu + .0050 * P["neck"]
    d = smin(d, cone(q, [0, 1.385, -.034], [0, 1.50, -.016], nr + .007, nr), .036)
    d = smin(d, cone(q, [.014 + .004 * m, 1.434 + .022 * m + .010 * mu, -.038], [J[0] - .030, J[1] + .006 + .004 * m, -.024], .020 + .009 * m + .003 * mu, .022 + .009 * m + .003 * mu), .060)      # the slope from neck to shoulder
    mid = np.array([J[0] * .50, 1.4010, .0275 + .003 * m])      # collarbone: two lengths of one curve
    d = smin(d, smin(cone(q, [.014, 1.3985, .0285 + .004 * m], mid, .0048, .0044), cone(q, mid, [J[0] - .022, J[1] + .0235, -.002], .0044, .0046), .004) + .0006 * wt, .019)
    d = smin(d, cone(q, [.0105, 1.3960, .0300 + .003 * m], [.0470 + .008 * m, 1.520, -.0230], .0050 + .0017 * m, .0085 + .003 * m), .022)      # the muscle from behind the ear to the breastbone
    d = d - relief(q, P)
    # breasts
    if m < .999:
        bu = P["bust"]; br = .0495 + (.019 if bu > 0 else .013) * bu + .0065 * wt; br = max(br, .026) * (1 - m); k = br / .0495
        c = [.0655 + .0025 * bu, 1.2215 - .0060 * max(bu, 0) - .006 * fat, .0565 + .0085 * bu + .008 * fat]
        bre = ellipsoid(q, c, [br * 1.03 + 1e-3, br * 1.00 + 1e-3, br * 1.02 + 1e-3])
        bre = smin(bre, cone(q, [.088, 1.318, .044], [.0700, 1.2420, .0660 + .0070 * bu], .016, .036 * (.25 + .75 * k)), .050)
        d = smin(d, bre + .040 * m, .020 + .020 * m)
    # navel
    if True:
        nz = torso_front(P, 1.030)
        d = smax(d, -ellipsoid(q, [0, 1.030, nz + .0025], [.0040, .0066 + .001 * fat, .0085]), .008)
    # glutes, both sides so the cleft is soft
    gl = (.0140 if P["glutes"] > 0 else .010) * P["glutes"] + .009 * wt
    gr = [.0735 - .0050 * m, .0760 - .0040 * m + gl * .45, .0620 + gl - .0085 * m]
    gc = [.0675, .8860 + .003 * P["glutes"] + .004 * m, -.0560 - gl * .7 + .0055 * m]
    glu = smin(ellipsoid(q, gc, gr), ellipsoid(r, gc, gr), .010)
    glu = glu + (.0040 * m + .0020 * mu) * G(x, .122, .022) * G(y, .895, .036)      # hollow at the side of a man's glute
    d = smin(d, glu, .034)
    # legs
    d2 = leg(q, P); d = smin(d, smin(d2, leg(r, P), .012), .050)
    d = smin(d, foot(q, P), .020)
    return smin(d, arm(q, P), .034)

def torso_front(P, y):
    """Where the front of the stomach is on the centre line."""
    k = ("front", tuple(sorted(P.items())), y)
    if k not in _FRONT:
        z = torch.linspace(.05, .30, 1200); p = torch.stack([torch.full_like(z, .003), torch.full_like(z, y), z], 1); d = torso(p, P); _FRONT[k] = float(z[(d < 0).sum().clamp(max=1199)])
    return _FRONT[k]
_FRONT = {}

def arm(q, P):
    """Shoulder cap, upper arm with biceps and triceps, forearm, hand."""
    m, wt, mu = P["male"], P["weight"], P["muscle"]; J, E, W = arm_joints(P)
    g = 1 + (.10 + .06 * m) * mu + .20 * wt + .13 * P["arms"]; gf = 1 + (.07 + .03 * m) * mu + .13 * wt + .11 * P["forearms"]
    d = ellipsoid(q, J + np.array([-.004 + .003 * m, -.0365 - .003 * m, .002]), np.array([.0385 + .0070 * m, .0600 + .0060 * m, .0430 + .0075 * m]) * (1 + .75 * (g - 1)))
    L = np.linalg.norm(J - E); u = local(q, E, frame(J - E, [0, 0, 1])); ys = np.array([-.02, .12, .30, .50, .70, .86, .97]) * L
    out = mix([.0295, .0300, .0320, .0340, .0355, .0365, .0360], [.0335, .0345, .0370, .0400, .0425, .0430, .0420], m)
    inn = mix([.0300, .0305, .0325, .0340, .0350, .0355, .0350], [.0345, .0350, .0380, .0405, .0415, .0415, .0410], m)
    fr = mix([.0290, .0300, .0350, .0385, .0375, .0365, .0360], [.0330, .0345, .0440, .0490, .0455, .0425, .0415], m)
    bk = mix([.0320, .0325, .0360, .0385, .0395, .0385, .0370], [.0360, .0380, .0430, .0470, .0480, .0455, .0430], m)
    bulge = np.array([0, .02, .10, .14, .10, .04, 0]) * mu
    d = smin(d, loft(u, ys, out * g, inn * g, fr * (g + bulge), bk * (g + bulge * .8), n=2.1, cap=.04), .030)
    if m + mu > 0: d = d + (.0009 * m + .0016 * mu) * G(u[:, 2], .004, .007) * S(.02, .035, u[:, 0].abs()) * G(u[:, 1], .50 * L, .18 * L)      # groove between biceps and triceps
    d = smin(d, ellipsoid(q, E + np.array([.002, .004, -.0270 - .003 * m]), [.012, .017, .010]), .022)      # elbow
    L = np.linalg.norm(E - W); u = local(q, W, frame(E - W, [0, 0, 1])); ys = np.array([-.05, .04, .20, .40, .60, .78, .92, 1.04]) * L
    fl = mix([.0160, .0155, .0185, .0260, .0320, .0340, .0325, .0290], [.0190, .0185, .0215, .0305, .0385, .0405, .0380, .0335], m)
    fn = mix([.0165, .0160, .0190, .0255, .0300, .0315, .0310, .0295], [.0195, .0190, .0220, .0300, .0355, .0370, .0360, .0340], m)
    ff = mix([.0225, .0215, .0245, .0310, .0350, .0355, .0335, .0300], [.0265, .0255, .0285, .0355, .0410, .0415, .0385, .0345], m)
    fb = mix([.0225, .0215, .0240, .0300, .0345, .0360, .0350, .0325], [.0265, .0255, .0280, .0345, .0400, .0420, .0405, .0365], m)
    k = 1 + (gf - 1) * np.array([.35, .4, .7, 1, 1, 1, 1, 1])
    d = smin(d, loft(u, ys, fl * k, fn * k, ff * k, fb * k, n=2.1, cap=.03), .026)
    return smin(d, hand(q, P), .018)

LEG_Y = np.array([.030, .075, .12, .20, .29, .35, .42, .475, .53, .61, .70, .78, .85, .93, 1.00])
def leg_axis(P):
    """Where the middle of the leg is, over LEG_Y."""
    return mix([.0705, .0705, .0712, .0735, .0755, .0768, .0785, .0795, .0808, .0830, .0855, .0878, .0893, .0860, .080],
               [.0830, .0830, .0838, .0855, .0872, .0878, .0878, .0872, .0875, .0880, .0888, .0893, .0897, .0860, .080], P["male"])
def stance(P): return -.0125 * (1 - P["male"])      # women stand with the feet a little closer
def leg(q, P):
    m, wt, mu = P["male"], P["weight"], P["muscle"]; x, y, z = q[:, 0], q[:, 1], q[:, 2]
    ys = LEG_Y; cx = leg_axis(P)
    cz = [-.026, -.026, -.024, -.018, -.013, -.010, -.004, .000, .003, .005, .005, .003, .000, -.004, -.006]
    out = mix([.0275, .0270, .0280, .0365, .0475, .0490, .0455, .0450, .0510, .0625, .0735, .0805, .0820, .0660, .030],
              [.0305, .0300, .0312, .0405, .0530, .0545, .0495, .0485, .0565, .0690, .0785, .0815, .0790, .0620, .030], m)
    inn = mix([.0280, .0275, .0275, .0355, .0460, .0475, .0445, .0460, .0500, .0610, .0730, .0830, .0850, .0620, .030],
              [.0310, .0305, .0302, .0390, .0510, .0520, .0475, .0490, .0535, .0630, .0725, .0790, .0815, .0600, .030], m)
    fr = mix([.0330, .0300, .0295, .0335, .0390, .0410, .0430, .0465, .0520, .0625, .0730, .0800, .0800, .0600, .030],
             [.0355, .0325, .0322, .0365, .0425, .0445, .0460, .0505, .0585, .0705, .0800, .0840, .0810, .0600, .030], m)
    bk = mix([.0330, .0310, .0335, .0445, .0600, .0615, .0510, .0425, .0480, .0610, .0720, .0785, .0800, .0600, .030],
             [.0355, .0335, .0362, .0485, .0660, .0675, .0540, .0445, .0520, .0655, .0750, .0790, .0785, .0600, .030], m)
    calf = np.exp(-((ys - .31) / .10) ** 2); thigh = np.exp(-((ys - .76) / .20) ** 4)
    f = 1 + mu * (.10 * calf + .08 * thigh) + wt * (.10 * calf + .17 * thigh + .05) + .13 * P["legs"] * thigh + .14 * P["calves"] * calf
    d = loft(q, ys, out * f + .010 * P["hips"] * np.exp(-((ys - .85) / .11) ** 2), inn * np.minimum(f, 1.03 + .10 * max(wt, 0)), fr * f, bk * f, cx, cz, n=2.0, cap=.02)
    s = stance(P); kx = float(np.interp(.49, ys, cx))
    h = (.0010 + .0022 * m + .0060 * mu) * G(x, kx - .030, .017) * G(y, .550, .030) * S(-.005, .025, z)               # teardrop above the inner knee
    h = h + (.0014 * m + .0048 * mu) * G(x, kx + .034, .018) * G(y, .615, .060) * S(-.02, .02, z)
    h = h - (.0008 * m + .0022 * mu) * G(z, -.012, .010) * S(kx + .02, kx + .045, x) * G(y, .650, .10)                # line down the outside of the thigh
    h = h - (.0006 + .0010 * m + .0022 * mu) * G(x, kx - .002, .008) * G(y, .325, .060) * S(.015, .04, -z)            # between the two heads of the calf
    h = h - (.0012 + .0010 * m) * (G(x, kx - .026, .010) + G(x, kx + .026, .010)) * G(y, .487, .024) * S(.01, .03, z)      # hollows beside the kneecap
    d = d - h
    d = smin(d, ellipsoid(q, [kx, .4900, .0310 + .003 * m], [.0205, .0290, .0170]), .026)                             # kneecap
    d = smin(d, ellipsoid(q, [kx, .4420, .0330 + .003 * m], [.0110, .0150, .0100]), .024)
    d = smin(d, ellipsoid(q, [.0560 + s, .084, -.022], [.0085, .012, .012]), .014)      # ankle bones
    d = smin(d, ellipsoid(q, [.1090 + s, .076, -.028], [.0080, .012, .011]), .014)
    return d

def foot(q, P):
    k = 1 + .10 * P["male"]
    q = q - T([stance(P), 0, 0]); c = np.array([.083, 0, -.02])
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
EYE_K = 1.09; EYE = np.array([.0318, 1.5770, .0580]); EYE_R = .0177 * EYE_K      # EYE_K: how much larger than life
def eye(P): return EYE + np.array([.0012 * P["face_w"] + .0006 * P["male"], 0, -.001 * P["male"]]), EYE_R * (1 + .10 * P["eye_size"] - .05 * P["male"])

def lids(x, P):
    """Upper and lower lid edge (height above the eye centre) over x measured from the eye centre, outwards."""
    s = EYE_K * (1 + .10 * P["eye_size"] - .05 * P["male"]); hw = .0181 * s
    t = torch.clamp(x / hw, -1, 1); a = 1 - t * t
    tilt = (.0021 + .0016 * P["eye_tilt"]) * EYE_K * t
    up = (.0079 - .0010 * P["male"]) * s * a ** .62 * (1 + .10 * t) + tilt
    lo = -.0055 * s * a ** .75 * (1 + .16 * t) + tilt
    return up, lo, hw

def mouth(P):
    return dict(y=1.5030, hw=.0228 * (1 + .14 * P["mouth_w"] + .08 * P["male"]), full=1.04 + .28 * P["lips"] - .26 * P["male"])

def head(p, P):
    m = P["male"]
    q = p.clone(); q[:, 0] = (q[:, 0] ** 2 + .0022 ** 2).sqrt()
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    ys = np.array([1.460, 1.466, 1.476, 1.490, 1.510, 1.532, 1.555, 1.578, 1.602, 1.622, 1.640, 1.652])
    w = mix([.010, .0165, .0245, .0325, .0425, .0520, .0600, .0665, .0700, .0670, .0540, .0400],
             [.019, .0300, .0400, .0490, .0560, .0615, .0665, .0700, .0720, .0690, .0550, .0410], m)
    f = [.052, .0630, .0690, .0710, .0735, .0755, .0765, .0770, .0780, .0720, .0560, .0420]
    b = [-.020, -.0080, .0060, .0260, .0560, .0820, .0960, .1020, .1010, .0900, .0700, .0520]
    w = np.array(w) * (1 + .055 * P["face_w"] + .045 * P["weight"] * np.exp(-((ys - 1.515) / .035) ** 2)) + .0050 * P["jaw"] * np.exp(-((ys - 1.495) / .020) ** 2)
    f = np.array(f) + .0040 * (P["chin"] + .5 * m) * np.exp(-((ys - 1.468) / .012) ** 2)
    cz = np.zeros_like(ys); cz[:5] = [.030, .026, .020, .010, 0]
    f = f - cz; b = np.maximum(np.array(b) + cz, [.010, .016, .024, .036] + [.05] * 8)
    d = loft(q, ys, w, w, f, b, cz=cz, n=2.12, cap=.03)
    d = smin(d, superellipsoid(q, [0, 1.612, -.0115], [.0738, .0850, .0920], 2.14), .030)
    # jaw line back to the ear, full cheeks
    jx = .0375 + .0125 * m + .0055 * P["jaw"]
    d = smin(d, cone(q, [.0085 + .0035 * m, 1.4755, .0550], [jx, 1.5200 - .0060 * m, .0080], .0100 + .004 * m, .0110 + .0035 * m), .030)
    d = smin(d, ellipsoid(q, [0, 1.4730 - .002 * P["chin"], .0600 + .003 * P["chin"] + .002 * m], [.0125 + .0085 * m, .0115 + .001 * m, .0120 + .001 * m]), .018)
    ck = .0024 * P["cheek"]
    d = smin(d, ellipsoid(q, [.0315, 1.5325, .0440], [.0232 - .0022 * m, .0255, .0256 - .0014 * m]), .030)
    d = smin(d, ellipsoid(q, [.0405, 1.5495, .0480 + ck], [.0222, .0165, .0205]), .030)
    d = smin(d, cone(q, [.012, 1.5990, .0705 + .004 * m], [.044, 1.6025, .0560 + .003 * m], .0070, .0070), .026)
    # eye sockets
    ec, er = eye(P)
    d = smax(d, -ellipsoid(q, ec + np.array([-.002, .0015, .0290]), [.0228, .0140, .0125]), .018)
    # nose
    nb, nl, nw = P["nose_b"], P["nose_l"], P["nose_w"]
    tip = np.array([0, 1.5385 - .0030 * nl, .0910 + .0030 * nl + .0020 * m])
    d = smin(d, cone(q, [0, 1.5880, .0715 + .0030 * nb + .003 * m], tip + np.array([0, .0045, -.0040]), .0043 + .0015 * m, .0055 + .0013 * m), .015)
    d = smin(d, ellipsoid(q, tip, [.0060 + .0012 * nw + .0027 * m, .0060 + .0008 * m, .0068 + .0008 * m]), .009)
    d = smin(d, cone(q, tip + np.array([0, -.0045, -.0040]), [0, 1.5255, .0765], .0034, .0040), .008)          # columella
    d = smin(d, ellipsoid(q, tip + np.array([.0066 + .0026 * nw + .0027 * m, -.0026, -.0105]), [.0042 + .0008 * nw + .0010 * m, .0046 + .0004 * m, .0076]), .008)
    d = smax(d, -ellipsoid(q, tip + np.array([.0045 + .0014 * nw + .0010 * m, -.0084, -.0078]), [.0021 + .0005 * nw, .0017, .0040]), .003)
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
    up = lip([(0, .0046), (.0050 * k, .0056), (.0115 * k, .0044), (.0180 * k, .0030), (hw, .0026)], [.0045, .0047, .0043, .0033, .0014], [.0012, .0012, .0008, .0002, -.0010])
    lo = lip([(0, -.0060), (.0065 * k, -.0056), (.0140 * k, -.0029), (hw * .97, .0020)], [.0063, .0060, .0046, .0014], [.0002, .0002, .0000, -.0010])
    seam = (1 - .55 * torch.clamp(x / hw, 0, 1) ** 2) * torch.exp(-((y - my - .0002 - .0028 * torch.clamp(x / hw, 0, 1.1) ** 2 + .0010 * torch.exp(-(x / .004) ** 2)) / .0011) ** 2) * torch.sigmoid((hw + .0005 - x) / .0007) * (z > .05)
    d = smin(d, up, .0034); d = smin(d, lo, .0034)
    d = d + .0017 * seam
    d = d + .0008 * torch.exp(-(x / .0030) ** 2) * torch.exp(-((y - my - .0150) / .0045) ** 2) * (z > .05)     # philtrum
    d = d + .0014 * torch.exp(-(x / .014) ** 2) * torch.exp(-((y - my + .0165) / .0045) ** 2) * (z > .05)      # under the lower lip
    d = d + .0008 * torch.exp(-((x - hw - .0016) / .0028) ** 2 - ((y - my - .0024) / .0036) ** 2) * (z > .03)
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
    v = local(q, [.0745 + .004 * P["face_w"], 1.5640, -.0120], Fe) / (1 + .16 * P["ears"])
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
    hi, lo = y > 1.415, y < 1.56
    both = hi & lo
    if lo.any(): d[lo] = body(p[lo], P)
    if hi.any():
        h = head(p[hi], P)
        k = .022
        d[hi] = torch.where(both[hi], smin(d[hi], h, k), h)
    return d
