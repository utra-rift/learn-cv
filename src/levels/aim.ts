// Lesson 2: aim and shoot. No camera: the levels simulate a ball with Euler's
// method, turn speed and angles into a velocity and back, solve for the shot,
// then shoot from a moving robot. Check calls the student's functions on a few
// scenarios (LevelTests) instead of playing clips.

import type { ScriptRun } from "#/runtimes/cv/types";
import type { ClipResult, Level } from "./types";

/** Python kept exactly as written, minus the first newline. */
const py = (strings: TemplateStringsArray, ...values: unknown[]) =>
	String.raw({ raw: strings }, ...values).replace(/^\n/, "");

/**
 * PEP 8 spacing for a script pieced together from snippets: two blank lines
 * before each top-level def, and after a def before the code that follows.
 */
function tidy(source: string): string {
	const out: string[] = [];
	let indented = false;
	for (const line of source.replace(/\n{3,}/g, "\n\n").split("\n")) {
		const top = line !== "" && !/^\s/.test(line);
		if (top && (line.startsWith("def ") || indented)) {
			while (out.length && out[out.length - 1] === "") out.pop();
			if (out.length) out.push("", "");
		}
		out.push(line);
		if (line !== "") indented = !top;
	}
	return `${out.join("\n").trimEnd()}\n`;
}

// ------------------------------------------------------------------ code

const HEADER = py`
import cv2
import numpy as np
import field

# Metres and seconds. x points ahead, y to the left, z up.
G = np.array([0.0, 0.0, -9.81])  # gravity: an acceleration, in m/s²
DT = 0.01                        # one step, in seconds
`;

const LOOP_END = py`
    cv2.imshow("field", img)
    if cv2.waitKey(30) == ord("q"):
        break
`;

const SIMULATE = py`
def simulate(p, v, T, dt=DT):
    """The ball's position every dt seconds for T seconds.

    p is where it starts and v its velocity, both [x, y, z].
    """
    p = np.array(p, dtype=float)
    v = np.array(v, dtype=float)
    path = [p]
    for _ in range(round(T / dt)):
        p = p + v * dt
        v = v + G * dt
        path.append(p)
    return path
`;

const EULER_STARTER = tidy(py`${HEADER}

def simulate(p, v, T, dt=DT):
    """The ball's position every dt seconds for T seconds.

    p is where it starts and v its velocity, both [x, y, z].
    """
    p = np.array(p, dtype=float)
    v = np.array(v, dtype=float)
    path = [p]
    for _ in range(round(T / dt)):
        # STEP 2: move the ball for one step

        # STEP 3: let gravity change its velocity for one step

        path.append(p)
    return path


# Velocity is a vector: metres per second along x, y and z.
field.slider("vx", 0, 15, 6)
field.slider("vy", -5, 5, 1)
field.slider("vz", 0, 10, 4)

while True:
    v = np.array([field.read("vx"), field.read("vy"), field.read("vz")])
    path = simulate(field.START, v, 1.2)
    img = field.draw(path, lines=[f"velocity [{v[0]:.1f}, {v[1]:.1f}, {v[2]:.1f}] m/s"])
${LOOP_END}`);

const EULER_SOLUTION = tidy(py`${HEADER}
${SIMULATE}

# Velocity is a vector: metres per second along x, y and z.
field.slider("vx", 0, 15, 6)
field.slider("vy", -5, 5, 1)
field.slider("vz", 0, 10, 4)

while True:
    v = np.array([field.read("vx"), field.read("vy"), field.read("vz")])
    path = simulate(field.START, v, 1.2)
    img = field.draw(path, lines=[f"velocity [{v[0]:.1f}, {v[1]:.1f}, {v[2]:.1f}] m/s"])
${LOOP_END}`);

const ANGLES_LOOP = py`
# The shooter's three dials.
field.slider("speed", 0, 20, 8)
field.slider("yaw", -45, 45, 0, step=1)
field.slider("pitch", 0, 80, 30, step=1)

while True:
    v = velocity_from(field.read("speed"), field.read("yaw"), field.read("pitch"))
    speed, yaw, pitch = aim_from(v)
    path = simulate(field.START, v, 1.5)
    img = field.draw(path, lines=[
        f"velocity [{v[0]:.1f}, {v[1]:.1f}, {v[2]:.1f}] m/s",
        f"speed {speed:.1f} m/s   yaw {yaw:.0f}   pitch {pitch:.0f}",
    ])
${LOOP_END}`;

const ANGLES_STARTER = tidy(py`${HEADER}
${SIMULATE}

def velocity_from(speed, yaw, pitch):
    """The velocity [vx, vy, vz] for a speed in m/s and angles in degrees.

    yaw turns left from straight ahead; pitch tilts up from flat.
    """
    yaw, pitch = np.radians(yaw), np.radians(pitch)
    flat = speed * np.cos(pitch)
    return np.array([flat * np.cos(yaw), flat * np.sin(yaw), speed * np.sin(pitch)])


def aim_from(v):
    """The other way round: the speed (m/s), yaw and pitch (degrees) of a velocity."""
    vx, vy, vz = v
    # STEP 2: speed is how long the velocity arrow is
    speed = 0.0
    # STEP 3: yaw, the angle seen from above
    yaw = 0.0
    # STEP 4: pitch, the angle seen from the side
    flat = 0.0
    pitch = 0.0
    return speed, yaw, pitch

${ANGLES_LOOP}`);

const ANGLES = py`
def velocity_from(speed, yaw, pitch):
    """The velocity [vx, vy, vz] for a speed in m/s and angles in degrees.

    yaw turns left from straight ahead; pitch tilts up from flat.
    """
    yaw, pitch = np.radians(yaw), np.radians(pitch)
    flat = speed * np.cos(pitch)
    return np.array([flat * np.cos(yaw), flat * np.sin(yaw), speed * np.sin(pitch)])


def aim_from(v):
    """The other way round: the speed (m/s), yaw and pitch (degrees) of a velocity."""
    vx, vy, vz = v
    speed = np.sqrt(vx**2 + vy**2 + vz**2)
    yaw = np.degrees(np.arctan2(vy, vx))
    flat = np.sqrt(vx**2 + vy**2)
    pitch = np.degrees(np.arctan2(vz, flat))
    return speed, yaw, pitch
`;

const ANGLES_SOLUTION = tidy(py`${HEADER}
${SIMULATE}${ANGLES}
${ANGLES_LOOP}`);

const HIT_LOOP = py`
field.slider("flight time", 0.3, 2.0, 0.8, step=0.05)
field.slider("distance", 2, 8, 5)
field.slider("height", 0, 2.5, 1.2)

while True:
    T = field.read("flight time")
    target = np.array([field.read("distance"), 1.0, field.read("height")])
    v = solve(field.START, target, T)
    speed, yaw, pitch = aim_from(v)
    path = simulate(field.START, v, T + 0.3)
    img = field.draw(path, target=target, lines=[
        f"flight time {T:.2f} s",
        f"speed {speed:.1f} m/s   yaw {yaw:.1f}   pitch {pitch:.1f}",
    ])
${LOOP_END}`;

const HIT_STARTER = tidy(py`${HEADER}
${SIMULATE}${ANGLES}

def solve(start, target, T):
    """The launch velocity that takes the ball from start to target in T seconds."""
    start = np.array(start, dtype=float)
    target = np.array(target, dtype=float)
    # STEP 2: this aims straight at the target, as if there were no gravity
    return (target - start) / T

${HIT_LOOP}`);

const SOLVE = py`
def solve(start, target, T):
    """The launch velocity that takes the ball from start to target in T seconds."""
    start = np.array(start, dtype=float)
    target = np.array(target, dtype=float)
    return (target - start - 0.5 * G * T**2) / T
`;

const HIT_SOLUTION = tidy(py`${HEADER}
${SIMULATE}${ANGLES}${SOLVE}
${HIT_LOOP}`);

const MOVE_LOOP = py`
field.slider("drive x", -3, 3, 0)
field.slider("drive y", -3, 3, 2)
field.slider("flight time", 0.3, 2.0, 0.8, step=0.05)

while True:
    robot_v = np.array([field.read("drive x"), field.read("drive y"), 0.0])
    T = field.read("flight time")
    speed, yaw, pitch = shoot_on_the_move(field.START, field.TARGET, robot_v, T)
    # What really happens: the ball leaves with the shooter's velocity plus the robot's.
    ball_v = velocity_from(speed, yaw, pitch) + robot_v
    path = simulate(field.START, ball_v, T + 0.3)
    img = field.draw(path, robot_v=robot_v, lines=[
        f"robot velocity [{robot_v[0]:.1f}, {robot_v[1]:.1f}] m/s",
        f"flywheel speed {speed:.1f} m/s   yaw {yaw:.1f}   pitch {pitch:.1f}",
    ])
${LOOP_END}`;

const MOVE_STARTER = tidy(py`${HEADER}
${SIMULATE}${ANGLES}${SOLVE}

def shoot_on_the_move(start, target, robot_v, T):
    """The flywheel speed (m/s), yaw and pitch (degrees) for a robot moving at robot_v."""
    v_ground = solve(start, target, T)   # the velocity the ball needs over the ground
    # STEP 2: the shooter's velocity, from v_ground and robot_v
    v_shooter = v_ground
    return aim_from(v_shooter)

${MOVE_LOOP}`);

const SHOOT_ON_THE_MOVE = py`
def shoot_on_the_move(start, target, robot_v, T):
    """The flywheel speed (m/s), yaw and pitch (degrees) for a robot moving at robot_v."""
    v_ground = solve(start, target, T)   # the velocity the ball needs over the ground
    v_shooter = v_ground - np.array(robot_v, dtype=float)
    return aim_from(v_shooter)
`;

const MOVE_SOLUTION = tidy(py`${HEADER}
${SIMULATE}${ANGLES}${SOLVE}${SHOOT_ON_THE_MOVE}
${MOVE_LOOP}`);

const DRAG_LOOP = py`
field.slider("drag", 0, 0.2, 0.05, step=0.01)
field.slider("flight time", 0.3, 2.0, 0.8, step=0.05)

while True:
    K = field.read("drag")
    T = field.read("flight time")
    plain = solve(field.START, field.TARGET, T)
    v = solve_drag(field.START, field.TARGET, T)
    speed, yaw, pitch = aim_from(v)
    img = field.draw([
        simulate_drag(field.START, v, T + 0.3),       # aimed for drag
        simulate_drag(field.START, plain, T + 0.3),   # aimed as if there were none
    ], lines=[
        f"drag {K:.2f} per m   flight time {T:.2f} s",
        f"speed {speed:.1f} m/s   yaw {yaw:.1f}   pitch {pitch:.1f}",
    ])
${LOOP_END}`;

const DRAG_STARTER = tidy(py`${HEADER}
K = 0.05   # drag strength, per metre: bigger for a lighter, fluffier ball

${SIMULATE}${ANGLES}${SOLVE}

def simulate_drag(p, v, T, dt=DT):
    """Like simulate, but the air pushes back on the ball."""
    p = np.array(p, dtype=float)
    v = np.array(v, dtype=float)
    path = [p]
    for _ in range(round(T / dt)):
        a = G   # STEP 2: add drag, which pushes against the velocity
        p = p + v * dt
        v = v + a * dt
        path.append(p)
    return path


def solve_drag(start, target, T, rounds=20):
    """The launch velocity that hits target after T seconds, with drag."""
    v = solve(start, target, T)   # a first guess: the answer without drag
    # STEP 3: shoot (simulate), see where it misses, nudge v, repeat
    return v

${DRAG_LOOP}`);

const DRAG_SOLUTION = tidy(py`${HEADER}
K = 0.05   # drag strength, per metre: bigger for a lighter, fluffier ball

${SIMULATE}${ANGLES}${SOLVE}

def simulate_drag(p, v, T, dt=DT):
    """Like simulate, but the air pushes back on the ball."""
    p = np.array(p, dtype=float)
    v = np.array(v, dtype=float)
    path = [p]
    for _ in range(round(T / dt)):
        a = G - K * np.linalg.norm(v) * v
        p = p + v * dt
        v = v + a * dt
        path.append(p)
    return path


def solve_drag(start, target, T, rounds=20):
    """The launch velocity that hits target after T seconds, with drag."""
    v = solve(start, target, T)   # a first guess: the answer without drag
    for _ in range(rounds):
        miss = simulate_drag(start, v, T)[-1] - target
        v = v - miss / T
    return v

${DRAG_LOOP}`);

// ------------------------------------------------------------------ tests

/** Shared by every test: reference physics, prefixed _ to stay out of the student's way. */
const TEST_HEADER = py`
import math as _m
import numpy as _np

_G = _np.array([0.0, 0.0, -9.81])


def _vec(x, n=3):
    try:
        a = _np.asarray(x, dtype=float).ravel()
    except (TypeError, ValueError):
        return None
    return [float(t) for t in a] if a.size == n else None


def _vel(s, y, p):
    y, p = _m.radians(y), _m.radians(p)
    f = s * _m.cos(p)
    return [f * _m.cos(y), f * _m.sin(y), s * _m.sin(p)]


def _close(a, b, tol):
    return a is not None and all(abs(x - y) <= tol for x, y in zip(a, b))


def _land(start, v, T):
    return [s + u * T + 0.5 * g * T * T for s, u, g in zip(start, v, _G)]


RESULTS = []
_missing = [n for n in _NEEDS if not callable(globals().get(n))]
if _missing:
    RESULTS = [{"missing": _missing[0]}]
`;

const EULER_TESTS = py`
_NEEDS = ["simulate"]
${TEST_HEADER}
for _name, _p0, _v0, _T, _dt in [
    ("lob", [0, 0, 0.4], [6, 1, 4], 1.0, 0.01),
    ("flat", [0, 0, 0.4], [12, -2, 1], 0.5, 0.01),
    ("straight up", [0, 0, 0], [0, 0, 8], 1.5, 0.01),
    ("small steps", [1, 0, 0.4], [5, 0, 5], 1.0, 0.001),
] if not _missing else []:
    _r = {"name": _name, "T": _T, "dt": _dt, "wantPoints": round(_T / _dt) + 1}
    RESULTS.append(_r)
    _path = simulate(_np.array(_p0, float), _np.array(_v0, float), _T, _dt)
    try:
        _pts = _np.array([_np.asarray(q, dtype=float) for q in _path], dtype=float)
        assert _pts.ndim == 2 and _pts.shape[1] == 3 and len(_pts) > 0
    except Exception:
        _r["bad"] = type(_path).__name__
        continue
    _exact = _np.array(_land(_p0, _v0, _T))
    _straight = _np.array(_p0, float) + _np.array(_v0, float) * _T
    _r["points"] = len(_pts)
    _r["end"] = [round(float(x), 3) for x in _pts[-1]]
    _r["exact"] = [round(float(x), 3) for x in _exact]
    _r["error"] = float(_np.linalg.norm(_pts[-1] - _exact))
    _r["tolerance"] = 0.6 * 9.81 * _dt * _T + 0.002
    _r["moved"] = bool(_np.linalg.norm(_pts[-1] - _np.array(_p0, float)) > 1e-9)
    _r["same"] = bool(len(_pts) > 1 and _np.allclose(_pts, _pts[0]))
    _r["straight"] = bool(_np.linalg.norm(_pts[-1] - _straight) < 0.01)
`;

const ANGLES_TESTS = py`
_NEEDS = ["aim_from"]
${TEST_HEADER}
def _aim(v):
    vx, vy, vz = v
    return [_m.sqrt(vx * vx + vy * vy + vz * vz), _m.degrees(_m.atan2(vy, vx)),
            _m.degrees(_m.atan2(vz, _m.hypot(vx, vy)))]

for _v in [[6, 1, 4], [10, -4, -1], [-3, 2, 1]] if not _missing else []:
    _want = _aim(_v)
    _got = _vec(aim_from(_np.array(_v, dtype=float)))
    _r = {"fn": "aim_from", "args": _v, "want": _want, "got": _got}
    RESULTS.append(_r)
    if _got is None:
        continue
    _r["ok"] = _close(_got, _want, 0.05)
    _r["speedOk"] = abs(_got[0] - _want[0]) < 0.01
    _r["radians"] = _close(_got, [_want[0], _m.radians(_want[1]), _m.radians(_want[2])], 0.01)
    _r["order"] = _close(_got, [_want[0], _want[2], _want[1]], 0.05)
    _r["atan"] = _close(_got, [_want[0], _m.degrees(_m.atan(_v[1] / _v[0])), _want[2]], 0.05)
`;

const HIT_TESTS = py`
_NEEDS = ["solve"]
${TEST_HEADER}
for _start, _target, _T in [
    ([0, 0, 0.4], [5, 1, 1.2], 0.8),
    ([0, 0, 0.4], [3, -1, 2.4], 1.0),
    ([0, 0, 0.4], [7, 0.5, 0.5], 0.6),
    ([0.5, 0.2, 0.3], [4, 2, 1.8], 1.2),
] if not _missing else []:
    _got = _vec(solve(_np.array(_start, float), _np.array(_target, float), _T))
    _r = {"target": _target, "T": _T, "got": _got}
    RESULTS.append(_r)
    if _got is None:
        continue
    _end = _land(_start, _got, _T)
    _r["miss"] = _m.dist(_end, _target)
    _r["low"] = _target[2] - _end[2]
    _r["drop"] = 0.5 * 9.81 * _T * _T
    _d = [t - s for s, t in zip(_start, _target)]
    _r["noGravity"] = _close(_got, [x / _T for x in _d], 1e-3)
    _r["noStart"] = _close(_got, [(t - 0.5 * g * _T * _T) / _T for t, g in zip(_target, _G)], 1e-3) and _start != [0, 0, 0]
`;

const MOVE_TESTS = py`
_NEEDS = ["shoot_on_the_move"]
${TEST_HEADER}
for _robot, _T in [([0, 2, 0], 0.8), ([2, 0, 0], 0.8), ([-1.5, -1, 0], 1.0), ([1, 1.5, 0], 0.6)] if not _missing else []:
    _start, _target = [0, 0, 0.4], [5, 1, 1.2]
    _got = _vec(shoot_on_the_move(_np.array(_start, float), _np.array(_target, float), _np.array(_robot, float), _T))
    _r = {"robot": _robot, "T": _T, "got": _got}
    RESULTS.append(_r)
    if _got is None:
        continue
    _ball = [a + b for a, b in zip(_vel(*_got), _robot)]
    _end = _land(_start, _ball, _T)
    _r["miss"] = _m.dist(_end, _target)
    _drift = [r * _T for r in _robot]
    _r["drift"] = _m.hypot(*_drift)
    _r["ignored"] = _m.dist(_end, [t + d for t, d in zip(_target, _drift)]) < 0.02
    _r["added"] = _m.dist(_end, [t + 2 * d for t, d in zip(_target, _drift)]) < 0.02
    _need = [(t - s - 0.5 * g * _T * _T) / _T - r for s, t, g, r in zip(_start, _target, _G, _robot)]
    _r["vector"] = _close(_got, _need, 1e-3)
`;

const DRAG_TESTS = py`
_NEEDS = ["simulate_drag", "solve_drag"]
${TEST_HEADER}
_K = 0.05


def _drag_end(p, v, T, dt=0.0005):
    p, v = _np.array(p, float), _np.array(v, float)
    for _ in range(round(T / dt)):
        a = _G - _K * _np.linalg.norm(v) * v
        p, v = p + v * dt, v + a * dt
    return p


if not _missing:
    K = _K
    for _name, _p0, _v0, _T in [("lob", [0, 0, 0.4], [6, 1, 5], 1.0), ("fast", [0, 0, 0.4], [15, 0, 3], 0.6)]:
        _r = {"fn": "simulate_drag", "name": _name}
        RESULTS.append(_r)
        _path = simulate_drag(_np.array(_p0, float), _np.array(_v0, float), _T)
        _end = _vec(_path[-1]) if len(_path) else None
        if _end is None:
            _r["bad"] = type(_path).__name__
            continue
        _r["error"] = _m.dist(_end, _drag_end(_p0, _v0, _T))
        _r["noDrag"] = _m.dist(_end, _land(_p0, _v0, _T)) < 0.08
        _r["pushes"] = _m.dist(_end, _p0) > _m.dist(_land(_p0, _v0, _T), _p0) + 0.05
    for _target, _T in [([5, 1, 1.2], 0.8), ([7, -1, 2.0], 1.1)]:
        _start = [0, 0, 0.4]
        _r = {"fn": "solve_drag", "target": _target, "T": _T}
        RESULTS.append(_r)
        _got = _vec(solve_drag(_np.array(_start, float), _np.array(_target, float), _T))
        _r["got"] = _got
        if _got is None:
            continue
        _r["miss"] = _m.dist(_drag_end(_start, _got, _T), _target)
        _plain = [(t - s - 0.5 * g * _T * _T) / _T for s, t, g in zip(_start, _target, _G)]
        _r["plainMiss"] = _m.dist(_drag_end(_start, _plain, _T), _target)
        _r["unchanged"] = _close(_got, _plain, 1e-3)
`;

// ------------------------------------------------------------------ grading

type Finding = Record<string, unknown> & { missing?: string };

/** The tests' findings, or a failing result when a function isn't there. */
function findings(
	run: ScriptRun,
	signature: Record<string, string>,
): Finding[] | ClipResult[] {
	const results = (run.tests ?? []) as Finding[];
	const missing = results.find((r) => r.missing)?.missing;
	if (missing) {
		return [
			{
				clip: missing,
				passed: false,
				summary: `${missing}: not found ✗`,
				coach: `Check calls a function named \`${missing}\`. Keep its name and arguments as they were: \`def ${missing}(${signature[missing] ?? "..."}):\`.`,
			},
		];
	}
	if (!results.length) {
		return [
			{
				clip: "tests",
				passed: false,
				summary: "no results ✗",
				coach:
					"Check couldn't test your functions. Make sure the script runs, then try again.",
			},
		];
	}
	return results;
}

const isResult = (list: Finding[] | ClipResult[]): list is ClipResult[] =>
	list.length > 0 && "passed" in list[0];

/** A number from the tests; null (NaN or infinity in Python) counts as huge. */
const num = (value: unknown) =>
	typeof value === "number" ? value : Number.POSITIVE_INFINITY;
const cm = (metres: number) =>
	!Number.isFinite(metres)
		? "a long way"
		: metres >= 10
			? `${Math.round(metres)} m`
			: `${Math.round(metres * 100)} cm`;
const tick = (passed: boolean) => (passed ? "✓" : "✗");
const fmt = (values: unknown) =>
	Array.isArray(values)
		? `[${values.map((v) => (typeof v === "number" ? +v.toFixed(2) : v)).join(", ")}]`
		: String(values);

function measureEuler(run: ScriptRun): ClipResult[] {
	const list = findings(run, { simulate: "p, v, T, dt=DT" });
	if (isResult(list)) return list;
	return list.map((r) => {
		const name = String(r.name);
		const T = r.T as number;
		const dt = r.dt as number;
		const fail = (coach: string, summary = `${name}: ✗`): ClipResult => ({
			clip: name,
			passed: false,
			summary,
			coach,
		});
		if (r.bad)
			return fail(
				`\`simulate\` should return a list of [x, y, z] points. It returned a \`${r.bad}\`.`,
			);
		if (r.points !== r.wantPoints)
			return fail(
				`\`simulate\` gave ${r.points} points for a ${T} s throw in steps of ${dt} s. There should be ${r.wantPoints}: the start, then one after every step.`,
				`${name}: ${r.points} points, not ${r.wantPoints} ✗`,
			);
		if (!r.moved)
			return fail(
				"The ball never moves: every point in the path is where it started. Under STEP 2, move `p` by how far it goes in one step at velocity `v`.",
				`${name}: never moves ✗`,
			);
		if (r.same)
			return fail(
				"Every point in your path is the same point. `p += ...` changes the array in place, so the path holds that one array many times over. Write `p = p + ...` to make a new one each step.",
				`${name}: every point is the same ✗`,
			);
		if (r.straight)
			return fail(
				"It flies in a straight line: nothing changes the velocity. Under STEP 3, let gravity change `v` for one step, the way velocity changed `p`.",
				`${name}: a straight line ✗`,
			);
		const error = num(r.error);
		const passed = error <= (r.tolerance as number);
		return {
			clip: name,
			passed,
			summary: `${name}: ends ${cm(error)} from the exact answer ${tick(passed)}`,
			coach: passed
				? undefined
				: `After ${T} s your ball is at ${fmt(r.end)}; a real one is at ${fmt(r.exact)}. Both updates take one step's worth: position changes by velocity × \`dt\`, velocity by \`G\` × \`dt\`.`,
		};
	});
}

function measureAngles(run: ScriptRun): ClipResult[] {
	const list = findings(run, { aim_from: "v" });
	if (isResult(list)) return list;
	return list.map((r) => {
		const fn = String(r.fn);
		const call = `${fn}(${(r.args as number[]).join(", ")})`;
		const passed = Boolean(r.ok);
		const result: ClipResult = {
			clip: call,
			passed,
			summary: `${call} ${tick(passed)}`,
		};
		if (passed) return result;
		if (r.got === null) {
			result.coach =
				"`aim_from` should return three numbers: `return speed, yaw, pitch`.";
			return result;
		}
		if (!r.speedOk)
			result.coach = `\`${call}\` gives a speed of ${(r.got as number[])[0].toFixed(2)}; the arrow is ${(r.want as number[])[0].toFixed(2)} m/s long. Speed is the length of the velocity: √(vx² + vy² + vz²).`;
		else if (r.radians)
			result.coach =
				"`np.arctan2` gives radians. Return degrees, like the dials: `np.degrees` converts.";
		else if (r.order)
			result.coach =
				"Yaw and pitch are the wrong way round. Return `speed, yaw, pitch`, in that order.";
		else if (r.atan)
			result.coach = `\`np.arctan(vy / vx)\` can't tell ahead from behind: a ball going back and left looks like one going ahead and right. \`np.arctan2(vy, vx)\` can. \`${call}\` should have a yaw of ${(r.want as number[])[1].toFixed(1)}°.`;
		else
			result.coach = `\`${call}\` gives ${fmt(r.got)}; it should be ${fmt(r.want)}: speed, yaw, pitch. Yaw is the angle of (vx, vy) seen from above; pitch is how far vz tilts the arrow up from flat.`;
		return result;
	});
}

function measureHit(run: ScriptRun): ClipResult[] {
	const list = findings(run, { solve: "start, target, T" });
	if (isResult(list)) return list;
	return list.map((r) => {
		const T = r.T as number;
		const name = `${fmt(r.target)} in ${T} s`;
		if (r.got === null)
			return {
				clip: name,
				passed: false,
				summary: `${name} ✗`,
				coach:
					"`solve` should return the launch velocity: three numbers, like `np.array([vx, vy, vz])`.",
			};
		const miss = num(r.miss);
		const passed = miss < 0.02;
		const result: ClipResult = {
			clip: name,
			passed,
			summary: `${name}: ${passed ? "hits" : `misses by ${cm(miss)}`} ${tick(passed)}`,
		};
		if (passed) return result;
		const drop = r.drop as number;
		if (r.noGravity)
			result.coach = `It aims straight at the target, and in ${T} s gravity pulls the ball ${cm(drop)} under it. Aim one drop, \`0.5 * G * T**2\`, above the target instead.`;
		else if (Math.abs((r.low as number) - 2 * drop) < 0.02)
			result.coach = `It misses ${cm(2 * drop)} low: twice the drop. The drop has the wrong sign, so you aimed below the target. \`G\` points down: to go up, subtract it.`;
		else if (r.noStart)
			result.coach =
				"It works from the origin, but the ball starts at `start`. The distance it has to cover is target − start.";
		else
			result.coach = `For ${name} it misses by ${cm(miss)}. After T seconds the ball is at start + v·T + ½·G·T². Solve start + v·T + ½·G·T² = target for v.`;
		return result;
	});
}

function measureMove(run: ScriptRun): ClipResult[] {
	const list = findings(run, {
		shoot_on_the_move: "start, target, robot_v, T",
	});
	if (isResult(list)) return list;
	return list.map((r) => {
		const name = `driving ${fmt((r.robot as number[]).slice(0, 2))} m/s`;
		if (r.got === null)
			return {
				clip: name,
				passed: false,
				summary: `${name} ✗`,
				coach:
					"`shoot_on_the_move` should return three numbers: flywheel speed, yaw and pitch, like `aim_from` does.",
			};
		const miss = num(r.miss);
		const passed = miss < 0.02;
		const result: ClipResult = {
			clip: name,
			passed,
			summary: `${name}: ${passed ? "hits" : `misses by ${cm(miss)}`} ${tick(passed)}`,
		};
		if (passed) return result;
		if (r.vector)
			result.coach =
				"That's the right velocity, but the shooter needs dials: return `aim_from(...)` of it, so you give back speed, yaw and pitch.";
		else if (r.ignored)
			result.coach = `The shot drifts ${cm(r.drift as number)} with the robot: the ball keeps the robot's velocity on top of the shooter's. What must the shooter add so the two together make the velocity \`solve\` asked for?`;
		else if (r.added)
			result.coach = `It drifts twice as far (${cm(2 * (r.drift as number))}). You added the robot's velocity, but the robot already adds it to the ball. The shooter should make up the difference instead.`;
		else
			result.coach = `Driving at ${fmt(r.robot)} m/s it misses by ${cm(miss)}. The ball's velocity is the shooter's plus the robot's, and it has to equal what \`solve\` gives.`;
		return result;
	});
}

function measureDrag(run: ScriptRun): ClipResult[] {
	const list = findings(run, {
		simulate_drag: "p, v, T, dt=DT",
		solve_drag: "start, target, T, rounds=20",
	});
	if (isResult(list)) return list;
	return list.map((r) => {
		if (r.fn === "simulate_drag") {
			const name = `simulate_drag: ${r.name}`;
			if (r.bad)
				return {
					clip: name,
					passed: false,
					summary: `${name} ✗`,
					coach: "`simulate_drag` should return a list of [x, y, z] points.",
				};
			const error = num(r.error);
			const passed = error < 0.08;
			return {
				clip: name,
				passed,
				summary: `${name}: ${cm(error)} from the real thing ${tick(passed)}`,
				coach: passed
					? undefined
					: r.noDrag
						? "The ball flies as if there were no air. Under STEP 2, add drag to `a`: it points against the velocity, and it's K × speed × velocity."
						: r.pushes
							? "The ball goes further with drag than without: the drag points the wrong way. It should push against the velocity."
							: "Drag is off. The drag acceleration is −K × |v| × v, where |v| is the speed: `np.linalg.norm(v)`.",
			};
		}
		const T = r.T as number;
		const name = `solve_drag: ${fmt(r.target)} in ${T} s`;
		if (r.got === null)
			return {
				clip: name,
				passed: false,
				summary: `${name} ✗`,
				coach: "`solve_drag` should return a velocity: three numbers.",
			};
		const miss = num(r.miss);
		const passed = miss < 0.1;
		return {
			clip: name,
			passed,
			summary: `${name}: ${passed ? "hits" : `misses by ${cm(miss)}`} ${tick(passed)}`,
			coach: passed
				? undefined
				: r.unchanged
					? `That's still the no-drag answer, and the air makes it miss by ${cm(miss)}. Under STEP 3: simulate the shot with drag, see where it is after T seconds, and change v to make up the miss. Do that a few times.`
					: miss > num(r.plainMiss)
						? `It misses by ${cm(miss)}, worse than not correcting at all (${cm(r.plainMiss as number)}). Move the aim against the miss: if the ball ends up too far right, aim further left.`
						: `It misses by ${cm(miss)}. A miss of m metres after T seconds means v was off by about m / T. Take that off and go round again.`,
		};
	});
}

// ------------------------------------------------------------------ levels

export const AIM_LEVELS: Level[] = [
	{
		id: "8-euler",
		number: 8,
		lesson: 2,
		title: "Euler steps",
		minutes: 6,
		idea: "A ball in flight follows two rules. Its position changes by its **velocity**, and its velocity changes by gravity, an **acceleration**. Euler's method applies them in tiny steps of time: move a little, change the velocity a little, repeat. That's the whole simulator, and you'll test every shot with it today.",
		goal: "Fill in `simulate` so it returns where the ball is every `dt` seconds for `T` seconds.",
		steps: [
			{
				title: "Run it",
				body: "Press **Run** and drag the sliders. The target is the red bar; the top half is the field from the side, the bottom half from above. Nothing flies yet: `simulate` never moves the ball.",
			},
			{
				title: "Move it",
				body: "In a short time `dt`, a ball moving at velocity **v** goes **v** × `dt` further. So one step is p → p + v·dt. Write it under STEP 2 and run: a straight line.",
				images: [
					{
						src: "/figures/aim-euler.jpg",
						alt: "A curved flight path, with straight segments that each follow the curve's direction for one time step.",
						caption: "each step goes straight for dt, then turns",
					},
				],
			},
			{
				title: "Add gravity",
				body: "Gravity doesn't move the ball directly. It changes the velocity, the same way velocity changes position: v → v + G·dt. Write it under STEP 3. Now it's an arc.",
			},
			{
				title: "Try big steps",
				body: "Set `DT = 0.2` and run it. Euler's method pretends the velocity stays the same for a whole step, so big steps cut corners and the ball ends up in the wrong place. Put it back to `0.01`, then hit the target with the sliders.",
			},
			{
				title: "Check it",
				body: "Switch to **Check** and press it. It compares your path with the exact physics for four throws.",
			},
		],
		presenter: [
			"Open with the message on the board: shooting on the move is Euler's method for 3D projectile motion. Given the target and the robot's velocity, solve for flywheel speed, turret yaw and pitch. Today builds it in four quick levels: simulate, read the dials, solve, move. It's a 30-minute session, so keep each level to its minutes and live-code the step if the room stalls.",
			"Velocity vs speed, said once now and all lesson: velocity is a vector (which way and how fast), speed is one number (how fast). The robot has a velocity; the flywheel has a speed.",
			"Draw Euler on the board: a curve, then straight segments that follow its direction for one dt each. Smaller dt hugs the curve. The error after a flight is about ½·g·dt·T, so 5 cm for a 1 s flight at dt = 0.01.",
			"The common bug is `p += v * dt`: it changes the array in place, so the path is the same point many times over. Check says so.",
		],
		hints: [
			"Each step changes `p` using `v`, then `v` using `G`. Both use `dt`, the time one step takes. Write `p = p + ...` rather than `p += ...`, so each point in the path stays its own array.",
			"```\np = p + v * dt\nv = v + G * dt\n```",
		],
		why: "Move by velocity × dt, change velocity by acceleration × dt, repeat: that's Euler's method. It works for any force you can write down, which is why it can handle drag later.",
		clips: [],
		tests: {
			python: EULER_TESTS,
			what: "four throws",
			measure: measureEuler,
		},
		watch: {},
		starter: EULER_STARTER,
		solution: EULER_SOLUTION,
		wrongAnswers: [
			{
				name: "changes p in place",
				code: EULER_SOLUTION.replace(
					"        p = p + v * dt\n        v = v + G * dt",
					"        p += v * dt\n        v += G * dt",
				),
				expect: /same point/,
			},
			{
				name: "no gravity",
				code: EULER_SOLUTION.replace("        v = v + G * dt\n", ""),
				expect: /straight line/,
			},
			{
				name: "gravity without dt",
				code: EULER_SOLUTION.replace("v = v + G * dt", "v = v + G"),
				expect: /velocity × `dt`/,
			},
		],
	},
	{
		id: "9-speed-and-angles",
		number: 9,
		lesson: 2,
		title: "Speed and angles",
		minutes: 7,
		continues: true,
		idea: "A turret doesn't set a velocity directly. It has three dials: the **flywheel** sets the speed, **yaw** turns the turret left and right, and **pitch** tilts the shooter up. Velocity is the arrow; speed is how long it is, and yaw and pitch are which way it points. `velocity_from` turns the dials into an arrow; you'll write the way back.",
		goal: "Write `aim_from(v)`: the speed, yaw and pitch of a velocity.",
		steps: [
			{
				title: "Run it",
				body: "Your `simulate` is in. Drag the dials and the shot moves, but the readout says speed 0: `aim_from` can't read the arrow yet. Read `velocity_from`: pitch splits the speed into **up** and **flat**, and yaw splits the flat part into **ahead** (x) and **left** (y).",
				images: [
					{
						src: "/figures/aim-angles.jpg",
						alt: "From the side, the speed arrow tilted up by pitch splits into flat and up parts. From above, the flat part turned by yaw splits into ahead and left parts.",
						caption: "pitch splits up and flat; yaw splits flat into x and y",
					},
				],
			},
			{
				title: "Speed",
				body: "Speed is the length of the velocity arrow: √(vx² + vy² + vz²), Pythagoras in 3D. In Python, `vx**2` is vx squared and `np.sqrt(...)` is a square root. Set `speed` under STEP 2. The readout should match the speed dial.",
			},
			{
				title: "Yaw",
				body: "Now go back from the arrow to the angles. Any angle in a right triangle comes from its two short sides: `np.arctan2(up, across)` gives it, **up side first**. It answers in radians, but the dials read degrees, so wrap it in `np.degrees(...)`. Seen from above, the arrow goes vx ahead and vy left. Which side is up and which is across? Set `yaw` under STEP 3 and turn the yaw dial: the readout should follow it, left and right.",
				images: [
					{
						src: "/figures/aim-arctan2.jpg",
						alt: "A right triangle with an across side and an up side. np.arctan2(up, across) gives the angle in radians, and np.degrees turns radians into degrees.",
						caption: "two sides in, angle out",
						wide: true,
					},
					{
						src: "/figures/aim-yaw.jpg",
						alt: "The velocity seen from above: vx ahead along the bottom, vy to the left up the side, and yaw the angle at the robot.",
						caption: "yaw, seen from above",
					},
				],
			},
			{
				title: "Pitch",
				body: "Pitch is the same trick, seen from the side. The up side is vz. The across side is the **flat** part: how long the arrow looks from above, Pythagoras again with only vx and vy. Set `flat`, then `pitch`, under STEP 4, and check the readout follows the pitch dial.",
				images: [
					{
						src: "/figures/aim-pitch.jpg",
						alt: "The velocity seen from the side: the flat part along the ground, vz up the side, and pitch the angle at the start.",
						caption: "pitch, seen from the side",
					},
				],
			},
			{
				title: "Aim by hand",
				body: "Hit the target with the dials, then find a different speed that also hits. Hitting a point leaves one dial free, which is why the next level adds one more rule.",
			},
			{
				title: "Check it",
				body: "Switch to **Check**: it reads three velocities, including one going backwards.",
			},
		],
		presenter: [
			"Draw two right triangles: from the side (speed, flat, up; angle pitch) and from above (flat, x, y; angle yaw). Walk through `velocity_from` with them (it's given), then they write the way back.",
			"Degrees vs radians trips most people. The dials are degrees because people read them; NumPy's trig is radians.",
			"Why arctan2: arctan(vy / vx) gives the same answer for a ball going ahead-right and back-left. Check has a backwards shot to catch it.",
			"Ask the room how many ways there are to hit the target. Infinitely many: a fast flat shot, a slow lob, everything in between. That's the free choice level 10 pins down with flight time.",
		],
		hints: [
			"Every angle is `np.degrees(np.arctan2(up, across))`; only the sides change. Yaw, from above: up is vy, across is vx. Pitch, from the side: up is vz, across is flat. `flat` is `np.sqrt(...)` of vx and vy squared, like speed without vz.",
			"```\nspeed = np.sqrt(vx**2 + vy**2 + vz**2)\nyaw = np.degrees(np.arctan2(vy, vx))\nflat = np.sqrt(vx**2 + vy**2)\npitch = np.degrees(np.arctan2(vz, flat))\n```",
		],
		why: "Velocity is a direction and a speed. The flywheel sets the speed and the turret sets the direction, and the trig turns one into the other.",
		clips: [],
		tests: {
			python: ANGLES_TESTS,
			what: "six shots",
			measure: measureAngles,
		},
		watch: {},
		starter: ANGLES_STARTER,
		solution: ANGLES_SOLUTION,
		wrongAnswers: [
			{
				name: "angles in radians",
				code: ANGLES_SOLUTION.replace(
					"yaw = np.degrees(np.arctan2(vy, vx))",
					"yaw = np.arctan2(vy, vx)",
				).replace(
					"pitch = np.degrees(np.arctan2(vz, flat))",
					"pitch = np.arctan2(vz, flat)",
				),
				expect: /gives radians/,
			},
			{
				name: "arctan instead of arctan2",
				code: ANGLES_SOLUTION.replace(
					"np.arctan2(vy, vx)",
					"np.arctan(vy / vx)",
				),
				expect: /ahead from behind/,
			},
			{
				name: "yaw and pitch swapped",
				code: ANGLES_SOLUTION.replace(
					"    return speed, yaw, pitch\n",
					"    return speed, pitch, yaw\n",
				),
				expect: /wrong way round/,
			},
		],
	},
	{
		id: "10-hit-it",
		number: 10,
		lesson: 2,
		title: "Hit it",
		minutes: 6,
		continues: true,
		idea: "To hit a point you need one more rule: how long the ball flies. Pick a flight time **T** and the physics fixes the rest. In T seconds the ball has to cover the distance to the target while gravity pulls it down by ½·g·T². Solve for the velocity, and `aim_from` turns it into speed, yaw and pitch.",
		goal: "Write `solve(start, target, T)`: the launch velocity that takes the ball from `start` to `target` in `T` seconds.",
		steps: [
			{
				title: "Run it",
				body: "The shot aims straight at the target, and gravity pulls it under. Drag the flight time: the longer it flies, the further it drops.",
			},
			{
				title: "The drop",
				body: "In T seconds, gravity alone pulls the ball down by ½·g·T², whatever else it's doing. In Python that's a vector, `0.5 * G * T**2`, and it points down because `G` does. At T = 0.8 s it's about 3 m: that's how far under the target the starter's shot lands. So don't aim at the target: aim one drop **above** it.",
				images: [
					{
						src: "/figures/aim-drop.jpg",
						alt: "From the side: a shot aimed straight at the target lands one drop below it. A shot aimed one drop above the target falls onto it.",
						caption: "aim one drop above the target",
					},
				],
			},
			{
				title: "Solve for v",
				body: "The starter's `(target - start) / T` is the velocity that gets to a point in T seconds with no gravity. Change the point it aims at to the one above the target. Careful with the sign: `G` points down, so going up means subtracting it. Write it under STEP 2; the target turns green for any flight time.",
			},
			{
				title: "Pick the time",
				body: "Drag the flight time, the distance and the height. A short time is a fast, flat shot; a long one is a slow lob; every one hits. On a robot, T comes from a table of distance → flight time that the team tunes.",
			},
			{
				title: "Check it",
				body: "Switch to **Check**: four targets, one shot from a starting point that isn't the origin.",
			},
		],
		presenter: [
			"Write the equation on the board and solve it together if the room is stuck: target = start + v·T + ½·G·T², so v = (target − start − ½·G·T²) / T. With G pointing down, that aims ½·g·T² high.",
			"Short on time? Do the algebra on the board with everyone, then let them type it. This is the closed form. The simulator agrees with it to a few centimetres: that's Euler's error at dt = 0.01.",
			"Why pick T and not speed: with T the answer is one line. Fixing the flywheel speed instead gives a quadratic with two answers (flat and lob); good to mention, not to do.",
			"On a robot: T from a lookup table against distance, tuned on the field. Further targets get longer flights.",
		],
		hints: [
			"The point above the target is `target - 0.5 * G * T**2` (minus, because `G` points down). Aim at it the way the starter aims at the target: subtract `start`, divide by `T`. The maths: start + v·T + ½·G·T² = target, solved for v.",
			"```\nreturn (target - start - 0.5 * G * T**2) / T\n```",
		],
		why: "Choose the flight time, and hitting a point is one equation: v = (target − start − ½·G·T²) / T. Speed, yaw and pitch come straight off that vector.",
		clips: [],
		tests: { python: HIT_TESTS, what: "four targets", measure: measureHit },
		watch: {},
		starter: HIT_STARTER,
		solution: HIT_SOLUTION,
		wrongAnswers: [
			{
				name: "gravity the wrong way",
				code: HIT_SOLUTION.replace(
					"(target - start - 0.5 * G * T**2) / T",
					"(target - start + 0.5 * G * T**2) / T",
				),
				expect: /wrong sign/,
			},
			{
				name: "ignores start",
				code: HIT_SOLUTION.replace(
					"(target - start - 0.5 * G * T**2) / T",
					"(target - 0.5 * G * T**2) / T",
				),
				expect: /target − start/,
			},
		],
	},
	{
		id: "11-on-the-move",
		number: 11,
		lesson: 2,
		title: "On the move",
		minutes: 7,
		continues: true,
		idea: "When the robot drives, the ball leaves the shooter with the robot's velocity added on: ball = shooter + robot. So find the velocity the ball needs over the ground (last level), then work out what the shooter must add to the robot's. Its length is the flywheel speed and its direction is the yaw and pitch.",
		goal: "Write `shoot_on_the_move(start, target, robot_v, T)`, returning the flywheel speed, yaw and pitch that hit the target from a moving robot.",
		steps: [
			{
				title: "Run it",
				body: "Drive with the sliders (the orange arrow). The shooter aims as if the robot stood still, and the shot drifts off by the robot's velocity × T.",
			},
			{
				title: "Take the robot away",
				body: "You know the velocity the ball needs (`v_ground`) and the robot's velocity. The ball gets both the shooter's and the robot's. Under STEP 2, work out what the shooter's velocity has to be.",
				images: [
					{
						src: "/figures/aim-move.jpg",
						alt: "Seen from above: the robot's velocity arrow and the shooter's velocity arrow add tip to tail to make the ball's velocity, which points at the target.",
						caption: "shooter + robot = what the ball needs",
					},
				],
			},
			{
				title: "Read the dials",
				body: "Drive straight at the target: the flywheel slows down, because the robot already supplies some speed. Drive sideways: the turret aims upstream. The robot gives a velocity, an arrow; the flywheel only gives a speed.",
			},
			{
				title: "Check it",
				body: "Switch to **Check**: four drives, in different directions and speeds.",
			},
		],
		presenter: [
			"The one idea: velocities add. Draw it tip to tail from above: robot arrow + shooter arrow = ball arrow, and the ball arrow is what level 10 solved. So shooter = ball − robot.",
			"Point out velocity vs speed again: the input is the robot's velocity (a vector); the output is the flywheel's speed (a number) plus two angles.",
			"Ask: driving towards the target, does the flywheel need more or less speed? Less. Driving away? More. Sideways? Turret leads upstream.",
			"What real robots add, if there's time: the turret's yaw is relative to the robot's heading (subtract it), the camera and shooter have latency (predict the robot's pose a little ahead), and T depends on distance, which changes as you drive (iterate: guess T, solve, recompute distance, repeat).",
		],
		hints: [
			"ball velocity = shooter velocity + robot velocity, and the ball velocity has to be `v_ground`. Solve that for the shooter's velocity.",
			"```\nv_shooter = v_ground - np.array(robot_v, dtype=float)\n```",
		],
		why: "Velocities add. Solve for what the ball needs over the ground, take away what the robot already gives it, and the rest is the shooter's job: its length is the flywheel speed and its direction is yaw and pitch.",
		clips: [],
		tests: { python: MOVE_TESTS, what: "four drives", measure: measureMove },
		watch: {},
		starter: MOVE_STARTER,
		solution: MOVE_SOLUTION,
		wrongAnswers: [
			{
				name: "adds the robot's velocity",
				code: MOVE_SOLUTION.replace(
					"v_ground - np.array(robot_v, dtype=float)",
					"v_ground + np.array(robot_v, dtype=float)",
				),
				expect: /twice as far/,
			},
			{
				name: "returns the velocity",
				code: MOVE_SOLUTION.replace(
					"    return aim_from(v_shooter)\n",
					"    return v_shooter\n",
				),
				expect: /return `aim_from/,
			},
		],
	},
	{
		id: "12-air-drag",
		number: 12,
		lesson: 2,
		title: "Air drag",
		minutes: 10,
		continues: true,
		idea: "Extra, for fast finishers or after the session. Real balls slow down. Drag pushes against the velocity, harder the faster the ball goes: a = G − K·|v|·v. There's no neat formula any more, but your Euler simulator doesn't mind: it's one more term. To aim, do what you'd do by eye: shoot, see where it misses, adjust, repeat.",
		goal: "Add drag to `simulate_drag`, then make `solve_drag` correct its aim until the shot hits with drag.",
		steps: [
			{
				title: "Run it",
				body: "Two shots: violet is aimed as if there were no air, cyan is `solve_drag`'s. For now they're the same, and they fly as if there were no air. Raise the drag slider: nothing changes yet.",
			},
			{
				title: "Add drag",
				body: "Drag is an acceleration against the velocity: −K × speed × velocity. Add it to `a` under STEP 2. |v|, the speed, is `np.linalg.norm(v)`. Run it: both shots now fall short.",
			},
			{
				title: "Shoot, miss, adjust",
				body: "Under STEP 3, loop `rounds` times: simulate the shot with drag, see where the ball is after `T` seconds, and change `v` to make up the miss. A miss of m metres after T seconds means v was off by about m / T.",
			},
			{
				title: "Check it",
				body: "Switch to **Check**: two drag throws, then two targets to hit with drag.",
			},
		],
		presenter: [
			"Not part of the 30 minutes: point fast finishers here, or set it as homework. The point: with drag there's no closed form, but Euler doesn't care, and 'simulate, measure the miss, correct' works for any physics you can simulate.",
			"Why m / T: changing v by Δv moves where the ball is at time T by about Δv·T. To cancel a miss m, change v by −m / T. Drag makes the real effect a bit smaller, so it takes a few rounds.",
			"Real numbers: a 9.5 in foam ball has K ≈ 0.05 per metre; a 17 mm plastic ball about 0.02. Teams measure it by firing and fitting.",
			"For moving shots with drag, the drag acts on the ball's velocity over the ground, so solve_drag for the ground velocity, then subtract the robot's velocity as in level 11.",
			"Other topics if there's still time: flywheel RPM from ball speed (the ball leaves at about half the wheel's surface speed with a hood, so RPM ≈ 60 · 2v / (π · wheel diameter), then tune), and latency compensation.",
		],
		hints: [
			"Drag: `a = G - K * np.linalg.norm(v) * v`. For the loop: `miss = simulate_drag(start, v, T)[-1] - target`, then nudge `v` against it.",
			"```\nfor _ in range(rounds):\n    miss = simulate_drag(start, v, T)[-1] - target\n    v = v - miss / T\n```",
		],
		why: "When the physics has no formula, simulate it with Euler and correct the aim by the miss. That's the same loop teams run on the robot with real drag, spin and lookup tables.",
		clips: [],
		tests: {
			python: DRAG_TESTS,
			what: "two throws and two targets",
			measure: measureDrag,
		},
		watch: {},
		starter: DRAG_STARTER,
		solution: DRAG_SOLUTION,
		wrongAnswers: [
			{
				name: "drag pushes the wrong way",
				code: DRAG_SOLUTION.replace(
					"a = G - K * np.linalg.norm(v) * v",
					"a = G + K * np.linalg.norm(v) * v",
				),
				expect: /wrong way/,
			},
			{
				name: "nudges with the miss",
				code: DRAG_SOLUTION.replace("v = v - miss / T", "v = v + miss / T"),
				expect: /against the miss/,
			},
		],
	},
];
