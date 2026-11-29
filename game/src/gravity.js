// The twist's arithmetic, kept in one place: the four gravity directions, the clockwise turn a
// placement causes, the two screen-relative axes that follow from it, and the camera roll that
// keeps gravity pointing down the screen.

/** In turn order. A placement moves gravity one step along this list: down, left, up, right. */
export const GRAVITY = [
  { index: 0, name: 'down', x: 0, y: 1 },
  { index: 1, name: 'left', x: -1, y: 0 },
  { index: 2, name: 'up', x: 0, y: -1 },
  { index: 3, name: 'right', x: 1, y: 0 },
];

export const DEFAULT_GRAVITY = 0;

export function gravityOf(index) {
  return GRAVITY[((index % 4) + 4) % 4];
}

/** Down -> left -> up -> right -> down: the clockwise turn on screen. */
export function turnClockwise(index) {
  return (index + 1) % 4;
}

/**
 * The screen axes inside a world where gravity is `g`.
 * `right` is the world direction that reads as screen-right; `up` is against gravity.
 */
export function screenAxes(g) {
  return {
    right: { x: g.y, y: -g.x },
    up: { x: -g.x, y: -g.y },
  };
}

/** The camera roll that puts a world direction onto screen-down, in radians. */
export function cameraRoll(index) {
  return (-index * Math.PI) / 2;
}

/** Unit heading of a screen-space arrow for a world direction, with the camera rolled by `roll`. */
export function rolledHeading(v, roll) {
  const cos = Math.cos(roll);
  const sin = Math.sin(roll);
  return { x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos };
}

/** Shortest signed difference between two angles, in (-PI, PI]. */
export function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Roll the current camera angle toward a target along the short way. */
export function approachAngle(from, to, rate, dt) {
  return from + angleDelta(from, to) * Math.min(1, rate * dt);
}
