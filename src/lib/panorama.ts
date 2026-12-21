/**
 * 360° (equirectangular) photo detection. Pure functions so the rules are
 * testable without a browser: a photo counts as 360 when its pixels are 2:1
 * within 1%, or when its XMP metadata carries GPano
 * ProjectionType=equirectangular (the tag every 360 camera writes).
 * Any width is accepted. A vendor may also mark a photo as 360 by hand when
 * it is roughly 2:1 (`canBe360`); anything else would look warped in the viewer.
 */

/** How far from exactly 2:1 an image may be and still read as equirectangular. */
const ASPECT_TOLERANCE = 0.01;
/** How far from 2:1 a photo may be for the manual "360°" button. */
const MANUAL_ASPECT_TOLERANCE = 0.1;

function nearTwoToOne(width: number, height: number, tolerance: number): boolean {
  if (width <= 0 || height <= 0) return false;
  return Math.abs(width / (2 * height) - 1) <= tolerance + 1e-9;
}

/** True when width:height is 2:1 within 1%. */
export function looksEquirect(width: number, height: number): boolean {
  return nearTwoToOne(width, height, ASPECT_TOLERANCE);
}

/** True when width:height is 2:1 within 10% (1.8:1 to 2.2:1), so it may be marked 360 by hand. */
export function canBe360(width: number, height: number): boolean {
  return nearTwoToOne(width, height, MANUAL_ASPECT_TOLERANCE);
}

/** True when a chunk of file text carries GPano ProjectionType=equirectangular. */
export function xmpSaysEquirect(head: string): boolean {
  if (!/GPano/i.test(head)) return false;
  return /ProjectionType\s*(?:>|=|=\s*")\s*"?equirectangular/i.test(head);
}

/** Convert degrees (the stored unit) to the radians Photo Sphere Viewer wants. */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
