/**
 * Portrait framing.
 *
 * Shared between the face stage and anything that has to know where the head
 * actually sits on screen (the thought clouds). Kept in one place so a cloud
 * never drifts into the face because one component moved and another did not.
 */

export const FRAME_H = 1.18;
export const FRAME_W = 1.05;

/**
 * The head sits slightly right of centre and just above it. The model's
 * bounds carry a neck below the chin, so the geometric centre of the head is
 * lower than the centre of the face.
 */
export const FACE_X = 0.02;
export const FACE_Y = 0.02;

/** Rough head width as a fraction of its height, for layout that clears it. */
export const HEAD_ASPECT = 0.74;

export interface HeadBounds {
  cx: number;
  cy: number;
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function headBounds(viewportWidth: number, viewportHeight: number): HeadBounds {
  const height = Math.min(viewportHeight * FRAME_H, viewportWidth * FRAME_W);
  const width = height * HEAD_ASPECT;
  const cx = viewportWidth * FACE_X;
  const cy = viewportHeight * FACE_Y;
  return {
    cx,
    cy,
    width,
    height,
    left: cx - width / 2,
    right: cx + width / 2,
    top: cy + height / 2,
    bottom: cy - height / 2,
  };
}
