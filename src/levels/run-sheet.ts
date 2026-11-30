/** The presenter's timings for each hour, on the landing page and in the notes window. */
export interface RunSheetRow {
	lesson: number;
	time: string;
	title: string;
	note: string;
	/** The level this row covers, if any. */
	level?: number;
}

export const RUN_SHEET: RunSheetRow[] = [
	{
		lesson: 1,
		time: "0:00",
		title: "Setup",
		note: "Everyone opens the site, checks the camera and downloads. Hand out tennis balls and sticky notes.",
	},
	{
		lesson: 1,
		time: "0:05",
		title: "Level 1 · Camera on",
		note: "The read-show-wait loop. Read the comments together on the projector.",
		level: 1,
	},
	{
		lesson: 1,
		time: "0:09",
		title: "Level 2 · Pixels",
		note: "Frames are NumPy arrays: [y, x], slices, mean. Everyone finds their object's hue.",
		level: 2,
	},
	{
		lesson: 1,
		time: "0:15",
		title: "Level 3 · See it",
		note: "HSV and inRange. Live-code steps 2 to 4, then let them tune.",
		level: 3,
	},
	{
		lesson: 1,
		time: "0:22",
		title: "Level 4 · Find it",
		note: "Morphology, contours, the size check.",
		level: 4,
	},
	{
		lesson: 1,
		time: "0:31",
		title: "Level 5 · Track it",
		note: "Predict and update. The longest one: go step by step on the projector.",
		level: 5,
	},
	{
		lesson: 1,
		time: "0:45",
		title: "Level 6 · Count fingers",
		note: "Background difference in a box, hull and defects.",
		level: 6,
	},
	{
		lesson: 1,
		time: "0:54",
		title: "Armor plates",
		note: "The closing demo, and what's next. Ends at 0:58.",
		level: 7,
	},
	{
		lesson: 2,
		time: "0:00",
		title: "The problem",
		note: "Put the message up: shooting on the move is Euler's method for 3D projectile motion. Given the target and the robot's velocity, solve for flywheel speed, yaw and pitch. Velocity vs speed. Open lesson 2 from the home page.",
	},
	{
		lesson: 2,
		time: "0:04",
		title: "Level 8 · Euler steps",
		note: "Two update lines. Draw the straight segments on the board. Try DT = 0.2.",
		level: 8,
	},
	{
		lesson: 2,
		time: "0:15",
		title: "Level 9 · Speed and angles",
		note: "Two triangles, side and top. Radians vs degrees, arctan2. How many ways to hit the target?",
		level: 9,
	},
	{
		lesson: 2,
		time: "0:26",
		title: "Level 10 · Hit it",
		note: "Pick the flight time; solve the equation for v together if the room is stuck.",
		level: 10,
	},
	{
		lesson: 2,
		time: "0:37",
		title: "Level 11 · On the move",
		note: "Velocities add tip to tail: shooter = ball − robot. Drive towards, away, sideways.",
		level: 11,
	},
	{
		lesson: 2,
		time: "0:49",
		title: "Level 12 · Air drag",
		note: "If there's time: drag has no formula, so simulate, measure the miss, correct. Otherwise wrap up.",
		level: 12,
	},
	{
		lesson: 2,
		time: "0:58",
		title: "Wrap up",
		note: "What robots add: heading, latency, T from a distance table, flywheel RPM. Ends at 1:00.",
	},
];
