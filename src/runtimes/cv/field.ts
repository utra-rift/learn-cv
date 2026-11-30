// A small Python module for lesson 2, written to Pyodide's file system as
// field.py so scripts can `import field`. It draws the shot (a side view and
// a view from above) and wraps trackbars as sliders in real units, so the
// student's code is only the physics.

export const FIELD_PY = `
"""Draws shots for lesson 2. Metres and seconds; x ahead, y to the left, z up."""
import math, time
import cv2
import numpy as np

START = np.array([0.0, 0.0, 0.4])     # where the ball leaves the shooter
TARGET = np.array([5.0, 1.0, 1.2])    # the middle of the target
HIT = 0.15                            # a pass this close counts as a hit, in metres
WINDOW = "field"

W, H = 640, 480
SCALE = 75.0                          # pixels per metre
X0 = 0.6                              # metres shown behind the robot
SIDE_Z = (-0.2, 3.0)                  # heights in the side view
TOP_Y = (-1.6, 1.6)                   # left-right in the view from above

BG = (38, 27, 18)
GRID = (70, 56, 44)
INK = (235, 228, 220)
MUTED = (160, 148, 136)
CYAN = (230, 205, 40)
VIOLET = (235, 110, 160)
AMBER = (40, 180, 245)
GREEN = (120, 220, 90)
RED = (90, 90, 240)
COLOURS = [CYAN, VIOLET, AMBER, MUTED]

_sliders = {}


def slider(name, lo, hi, value, step=0.1):
    """A trackbar on the field window that reads in real units: slider("speed", 0, 20, 9)."""
    count = int(round((hi - lo) / step))
    pos = int(round((value - lo) / step))
    cv2.namedWindow(WINDOW)
    cv2.createTrackbar(name, WINDOW, max(0, min(pos, count)), count, lambda v: None)
    _sliders[name] = (lo, step)


def read(name):
    """The value of a slider made with field.slider."""
    lo, step = _sliders[name]
    return round(lo + cv2.getTrackbarPos(name, WINDOW) * step, 6)


def _side(p):
    return (int(round((p[0] + X0) * SCALE)), int(round(240 - (p[2] - SIDE_Z[0]) * SCALE)))


def _top(p):
    """In the bottom half's own pixels: draw on img[240:]."""
    return (int(round((p[0] + X0) * SCALE)), int(round(240 - (p[1] - TOP_Y[0]) * SCALE)))


def _points(path):
    a = np.asarray(path, dtype=float)
    if a.ndim != 2 or a.shape[1] != 3:
        raise ValueError(f"a path is a list of [x, y, z] points; this one has shape {a.shape}")
    return a


def closest(path, target=TARGET):
    """How close the path comes to the target, in metres."""
    a = _points(path)
    return float(np.min(np.linalg.norm(a - np.asarray(target, float), axis=1)))


def _text(img, text, org, colour=INK, scale=0.45):
    cv2.putText(img, str(text), org, cv2.FONT_HERSHEY_SIMPLEX, scale, colour, 1, cv2.LINE_AA)


def _grid(img):
    for m in range(0, 10):
        x = int(round((m + X0) * SCALE))
        cv2.line(img, (x, 0), (x, H), GRID, 1)
    for z in range(0, 4):
        y = _side((0, 0, z))[1]
        cv2.line(img, (0, y), (W, y), GRID, 1)
    for yy in range(-1, 2):
        y = 240 + _top((0, yy, 0))[1]
        cv2.line(img, (0, y), (W, y), GRID, 1)
    ground = _side((0, 0, 0))[1]
    cv2.line(img, (0, ground), (W, ground), MUTED, 1)
    cv2.line(img, (0, 240), (W, 240), INK, 1)
    for m in range(1, 9):
        _text(img, f"{m} m", (int(round((m + X0) * SCALE)) + 3, ground + 14), MUTED, 0.38)
    _text(img, "SIDE", (W - 46, 18), MUTED, 0.4)
    _text(img, "ABOVE", (W - 56, 258), MUTED, 0.4)


def _arrow(img, a, b, colour):
    if math.dist(a, b) >= 3:
        cv2.arrowedLine(img, a, b, colour, 2, cv2.LINE_AA, tipLength=0.25)


def draw(paths, target=TARGET, robot_v=None, lines=(), dt=0.01):
    """The field from the side (top half) and from above (bottom half).

    paths: one path or a list of them; a path is a list of [x, y, z] points.
    The first path is the shot: the target lights up green when it passes
    within HIT of it. robot_v draws the robot's velocity as an arrow.
    """
    if len(paths) and np.ndim(paths[0]) == 1:
        paths = [paths]
    img = np.full((H, W, 3), BG, np.uint8)
    _grid(img)

    side, top = img[:240], img[240:]   # views into img: drawing on them draws on it, clipped

    # The robot, seen from the side and from above.
    s, t = _side(START), _top(START)
    half = int(0.3 * SCALE)
    cv2.rectangle(side, (s[0] - half, _side((0, 0, 0))[1]), (s[0] + half, s[1]), MUTED, 1)
    cv2.rectangle(top, (t[0] - half, t[1] - half), (t[0] + half, t[1] + half), MUTED, 1)
    if robot_v is not None:
        rv = np.asarray(robot_v, float)
        tip = START + rv * 0.5
        _arrow(top, _top(START), _top(tip), AMBER)
        _text(top, "robot", (t[0] - half, t[1] + half + 14), AMBER, 0.38)

    near = closest(paths[0], target) if len(paths) and len(paths[0]) else None
    hit = near is not None and near <= HIT

    # The target: a plate 0.3 m across, edge-on from the side and from above.
    tg = np.asarray(target, float)
    colour = GREEN if hit else RED
    cv2.line(side, _side(tg - [0, 0, HIT]), _side(tg + [0, 0, HIT]), colour, 4)
    cv2.line(top, _top(tg - [0, HIT, 0]), _top(tg + [0, HIT, 0]), colour, 4)

    for i, path in enumerate(paths):
        a = _points(path)
        if len(a) == 0:
            continue
        c = COLOURS[i % len(COLOURS)]
        for panel, view in ((side, _side), (top, _top)):
            pts = np.array([view(p) for p in a], np.int32)
            pts = np.clip(pts, -10000, 10000)
            cv2.polylines(panel, [pts.reshape(-1, 1, 2)], False, c, 2 if i == 0 else 1, cv2.LINE_AA)
        # The ball, flying along the path once a second or so.
        if i == 0:
            n = len(a)
            k = int((time.monotonic() / dt) % (n + 30))
            if k < n:
                cv2.circle(side, _side(a[k]), 5, INK, -1, cv2.LINE_AA)
                cv2.circle(top, _top(a[k]), 5, INK, -1, cv2.LINE_AA)

    y = 20
    for line in lines:
        _text(img, line, (10, y))
        y += 18
    if near is not None:
        _text(img, "HIT" if hit else f"misses by {near * 100:.0f} cm", (10, y), GREEN if hit else RED)
    return img
`;
