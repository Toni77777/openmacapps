/** Shadows around an image are more transparent than this, its own pixels are not. */
const OPAQUE = 200;

/** Finds the part of an image that is not a shadow or empty. Returns null when that is all of it. */
export function findContent(alpha, width, height) {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] < OPAQUE) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  const content = { left, top, width: right - left + 1, height: bottom - top + 1 };
  const isWhole = content.width === width && content.height === height;
  return right < 0 || isWhole ? null : content;
}
