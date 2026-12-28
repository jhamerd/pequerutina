"""Dibujos de guía (originales) de las dinámicas gratis. Uso: python3 scripts/generar-guias.py"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public" / "guias"
INK, SAGE, PEACH, SKY, CREAM, LINE = "#2f3b36", "#8fb9a8", "#f2b880", "#92b4ec", "#faf9f6", "#ebe7df"
SKIN, HAIR, WHITE = "#e9b08a", "#4a342a", "#ffffff"

def circle(x, y, r, fill, extra=""): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" {extra}/>'
def rect(x, y, w, h, fill, rx=6, extra=""): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" {extra}/>'
def path(d, fill="none", stroke=None, w=4, extra=""):
    s = f'stroke="{stroke}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"' if stroke else ""
    return f'<path d="{d}" fill="{fill}" {s} {extra}/>'
def text(x, y, t, size=22, fill=INK, extra=""):
    return f'<text x="{x}" y="{y}" font-family="system-ui,sans-serif" font-weight="700" font-size="{size}" fill="{fill}" text-anchor="middle" {extra}>{t}</text>'

def person(x, ground, adult, shirt, hands, pose="stand", face=0, long_hair=False):
    """hands: dos puntos absolutos donde terminan las manos. face: hacia dónde mira (-1, 0, 1)."""
    r = 27 if adult else 24
    body = 62 if adult else 40
    legs = {"stand": 52 if adult else 34, "sit": 0, "kneel": 10}[pose]
    hip = ground - legs - (14 if pose == "sit" else 0)
    top = hip - body
    hy = top - r + 4
    w = 44 if adult else 34
    out = []
    if pose == "stand":
        for dx in (-11, 11): out.append(path(f"M{x+dx} {hip-4} L{x+dx*1.3} {ground-5}", stroke=INK, w=13))
    elif pose == "kneel":
        out.append(path(f"M{x} {hip} L{x+(face or 1)*24} {ground-7} L{x-(face or 1)*14} {ground-6}", stroke=INK, w=13))
    else:
        out.append(path(f"M{x-30} {ground-10} Q{x} {ground-32} {x+30} {ground-10} Q{x} {ground+2} {x-30} {ground-10}Z", fill=INK))
    if long_hair: out.append(rect(x-r-3, hy-8, 2*r+6, r*1.9, HAIR, rx=r))
    out.append(rect(x-w/2, top, w, body+2, shirt, rx=17))
    for i, (hx, hyy) in enumerate(hands):
        sx = x + (-w/2+7 if i == 0 else w/2-7)
        mx, my = (sx+hx)/2 + (-8 if i == 0 else 8), (top+16+hyy)/2 + 8
        out.append(path(f"M{sx} {top+14} Q{mx} {my} {hx} {hyy}", stroke=shirt, w=12))
        out.append(circle(hx, hyy, 7.5, SKIN))
    out.append(circle(x, hy, r, SKIN))
    out.append(path(f"M{x-r} {hy-2} C{x-r} {hy-r*1.45} {x+r} {hy-r*1.45} {x+r} {hy-2} C{x+r*.45} {hy-r*.35} {x-r*.2} {hy-r*.8} {x-r} {hy-2}Z", fill=HAIR))
    ex = x + face*6
    for dx in (-8, 8): out.append(circle(ex+dx, hy+2, 2.8, INK))
    for dx in (-14, 14): out.append(circle(ex+dx, hy+11, 4, "#e08a78", 'opacity="0.55"'))
    out.append(path(f"M{ex-7} {hy+11} Q{ex} {hy+18} {ex+7} {hy+11}", stroke=INK, w=2.5))
    return "".join(out)

def adult(x, hands, **k): return person(x, k.pop("ground", 262), True, k.pop("shirt", SAGE), hands, long_hair=k.pop("long_hair", True), **k)
def kid(x, hands, **k): return person(x, k.pop("ground", 262), False, k.pop("shirt", PEACH), hands, **k)

def note(x, y, c=INK): return circle(x, y, 7, c) + path(f"M{x+6} {y} V{y-28} q14 4 14 16", stroke=c, w=3.5)
def bubble(x, y, label, tail, size=20, w=96):
    return path(f"M{x-10} {y+16} L{tail[0]} {tail[1]} L{x+10} {y+16}Z", fill=WHITE) + rect(x-w/2, y-24, w, 46, WHITE, rx=22) + text(x, y+7, label, size)
def pot(x, y, w=64, h=36, c=SKY):
    return rect(x-w/2-10, y-h+4, 14, 8, INK, rx=4) + rect(x+w/2-4, y-h+4, 14, 8, INK, rx=4) + rect(x-w/2, y-h, w, h, c, rx=9) + rect(x-w/2, y-h, w, 7, INK, rx=3, extra='opacity="0.25"')
def sock(x, y, c): return circle(x, y, 12, c) + path(f"M{x-8} {y-3} q8 8 16 0", stroke=WHITE, w=2.5)
def cup(x, y, c): return path(f"M{x-13} {y-30} H{x+13} L{x+18} {y} H{x-18}Z", fill=c) + rect(x-19, y-5, 38, 5, INK, rx=2, extra='opacity="0.2"')
def spoon(x1, y1, x2, y2): return path(f"M{x1} {y1} L{x2} {y2}", stroke="#b98a5e", w=6) + circle(x2, y2, 8, "#b98a5e")

SCENES = {
    "animales-sonidos": (SKY,
        adult(105, [(88, 228), (150, 205)], pose="sit", face=1) + kid(295, [(250, 208), (312, 232)], pose="sit", face=-1)
        + bubble(170, 62, "Muuu", (135, 110)) + bubble(285, 92, "Muu", (292, 140), w=84)
        + circle(200, 225, 23, WHITE) + circle(183, 207, 8, INK) + circle(217, 207, 8, INK) + rect(188, 228, 24, 15, "#e08a78", rx=7)
        + circle(192, 219, 3, INK) + circle(208, 219, 3, INK) + circle(195, 236, 2, INK) + circle(205, 236, 2, INK)),
    "baile-pausa": (SAGE,
        adult(120, [(62, 118), (182, 130)]) + kid(272, [(230, 140), (322, 138)])
        + note(196, 80) + note(46, 70, SKY) + note(350, 90, PEACH)
        + rect(318, 30, 54, 36, WHITE, rx=10) + rect(334, 39, 7, 18, INK, rx=2) + rect(349, 39, 7, 18, INK, rx=2)),
    "camino-cinta": (PEACH,
        path("M20 268 L130 250 L210 272 L300 250 L385 266", stroke=SKY, w=9) + kid(196, [(130, 176), (262, 176)], ground=258)
        + adult(330, [(292, 190), (362, 210)], face=-1, ground=250)
        + circle(196, 138, 13, "#c99a6b") + circle(186, 127, 6, "#c99a6b") + circle(206, 127, 6, "#c99a6b") + circle(192, 137, 2, INK) + circle(200, 137, 2, INK)),
    "cancion-nueva": (SKY,
        adult(125, [(90, 185), (185, 170)], face=1) + kid(275, [(218, 172), (318, 180)], face=-1)
        + note(185, 75) + note(225, 52, SAGE) + note(262, 82, PEACH) + note(55, 100, SAGE) + note(345, 120, INK)),
    "cuento-senala": (PEACH,
        adult(130, [(150, 214), (212, 196)], pose="sit", face=1) + kid(285, [(232, 204), (305, 228)], pose="sit", face=-1)
        + path("M152 190 L207 204 L262 190 L262 240 L207 254 L152 240Z", fill=WHITE, stroke=INK, w=3) + path("M207 204 V254", stroke=INK, w=3)
        + circle(178, 219, 11, PEACH) + rect(222, 214, 26, 17, SAGE, rx=8) + circle(245, 212, 8, SAGE)
        + bubble(285, 80, "", (288, 135), w=100) + circle(285, 80, 14, "#c99a6b") + rect(264, 70, 10, 24, HAIR, rx=5) + rect(296, 70, 10, 24, HAIR, rx=5) + circle(280, 77, 2.2, INK) + circle(290, 77, 2.2, INK) + circle(285, 85, 4, INK)),
    "instrumentos-cocina": (SAGE,
        adult(90, [(60, 200), (150, 188)], pose="kneel", face=1) + kid(285, [(232, 186), (320, 176)], pose="sit", face=-1)
        + pot(185, 258, c=SKY) + pot(262, 262, 54, 30, PEACH) + spoon(150, 188, 178, 215) + spoon(232, 186, 252, 222) + spoon(320, 176, 345, 150)
        + note(188, 80) + note(232, 105, SKY) + path("M170 195 l-8 -16 M192 196 l2 -18", stroke=INK, w=3)),
    "manitos": (SKY,
        rect(150, 196, 110, 26, WHITE, rx=12) + rect(190, 218, 30, 46, WHITE, rx=4) + path("M205 196 V150 q0 -14 -20 -12 v12", stroke="#8c9691", w=9)
        + path("M185 156 v32", stroke=SKY, w=7) + adult(96, [(70, 208), (170, 190)], face=1) + kid(300, [(198, 190), (322, 212)], face=-1)
        + circle(182, 180, 9, WHITE) + circle(196, 172, 7, WHITE) + circle(170, 170, 5, WHITE) + circle(208, 184, 6, WHITE)),
    "meter-sacar": (PEACH,
        adult(92, [(70, 225), (150, 196)], pose="kneel", face=1) + kid(298, [(240, 190), (325, 232)], pose="sit", face=-1)
        + pot(200, 262, 82, 50) + sock(150, 190, SAGE) + sock(232, 185, PEACH) + sock(188, 208, SKY) + sock(215, 210, SAGE) + sock(130, 252, SKY) + sock(262, 254, PEACH)
        + text(205, 105, "1, 2, 3…", 30)),
    "mural": (SAGE,
        rect(78, 44, 246, 158, WHITE, rx=8) + "".join(rect(x, y, 26, 14, PEACH, rx=2) for x, y in ((66, 38), (310, 38), (66, 192), (310, 192)))
        + circle(130, 82, 20, "#f6c945") + path("M178 170 V132 L205 110 L232 132 V170Z", stroke=INK, w=3, fill=SKY)
        + path("M260 168 V138 M260 138 q-24 -6 -12 -28 q14 -20 30 -2 q16 24 -18 30", stroke=SAGE, w=6) + path("M100 176 Q150 162 190 176 T300 172", stroke=SAGE, w=5)
        + adult(42, [(20, 205), (112, 140)], face=1) + kid(352, [(290, 160), (378, 215)], face=-1) + path("M112 140 l16 -12", stroke="#e0654f", w=8) + path("M290 160 l-14 -10", stroke=SKY, w=8)),
    "pelota-medias": (PEACH,
        adult(54, [(30, 205), (92, 185)], face=1) + kid(140, [(118, 215), (190, 158)], face=1, shirt=SKY)
        + path("M196 152 Q262 70 318 196", stroke=INK, w=3, extra='stroke-dasharray="3 10"') + sock(252, 108, PEACH)
        + path("M286 205 L262 188 M366 205 L390 188", stroke="#b98a5e", w=9) + rect(286, 205, 80, 58, "#d3a774", rx=4) + rect(286, 205, 80, 10, "#b98a5e", rx=2)
        + sock(98, 252, SAGE) + sock(196, 254, SKY)),
    "titeres-media": (SKY,
        adult(105, [(72, 175), (150, 112)], pose="kneel", ground=232, face=1) + kid(290, [(245, 122), (325, 170)], pose="kneel", ground=232, face=-1)
        + "".join(path(f"M{x-17} {y+18} V{y-6} q17 -22 34 0 V{y+18}Z", fill=c) + circle(x-6, y-4, 4, WHITE) + circle(x+6, y-4, 4, WHITE) + circle(x-6, y-4, 2, INK) + circle(x+6, y-4, 2, INK) + path(f"M{x-8} {y+6} q8 7 16 0", stroke=INK, w=2.5) for x, y, c in ((150, 100, PEACH), (245, 110, SAGE)))
        + rect(40, 190, 320, 74, "#d3a774", rx=10) + "".join(rect(x, 190, 6, 74, "#b98a5e", rx=2) for x in (110, 196, 282))
        + bubble(200, 45, "♥", (168, 82), size=28, w=90)),
    "torre-vasos": (SAGE,
        adult(82, [(62, 225), (130, 210)], pose="kneel", face=1) + kid(320, [(233, 140), (345, 230)], pose="kneel", face=-1)
        + cup(167, 262, SKY) + cup(207, 262, PEACH) + cup(247, 262, SKY) + cup(187, 230, PEACH) + cup(227, 230, SKY) + cup(207, 198, PEACH) + cup(228, 150, SKY) + cup(130, 232, PEACH)),
}

def svg(tint, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 290" width="400" height="290">{rect(0, 0, 400, 290, CREAM, rx=20)}'
            f'{rect(0, 0, 400, 290, tint, rx=20, extra=chr(111)+"pacity=\"0.28\"")}<ellipse cx="200" cy="266" rx="188" ry="13" fill="{INK}" opacity="0.07"/>{body}</svg>')

for name, (tint, body) in SCENES.items():
    (OUT / f"{name}.svg").write_text(svg(tint, body), encoding="utf-8")
print(len(SCENES), "guías")
