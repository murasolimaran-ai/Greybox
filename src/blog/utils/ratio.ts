/** Same 1% allowance as the database check. */
export const is16x9 = (width: number | null, height: number | null) =>
  Boolean(width && height && Math.abs(width * 9 - height * 16) <= height * 16 * 0.01);

export type Crop = { x: number; y: number; width: number; height: number };

/**
 * The 16:9 area of an image. Zoom 1 is the largest area that fits; panX and
 * panY (0 to 1) say where it sits in the space that is left.
 */
export function cropArea(
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
): Crop {
  const cropWidth = Math.min(width, (height * 16) / 9) / Math.max(zoom, 1);
  const cropHeight = (cropWidth * 9) / 16;
  return {
    x: (width - cropWidth) * panX,
    y: (height - cropHeight) * panY,
    width: cropWidth,
    height: cropHeight,
  };
}

/** Output size: exactly 16:9, never wider than 1920 and never upscaled. */
export function outputSize(cropWidth: number) {
  const steps = Math.max(1, Math.floor(Math.min(cropWidth, 1920) / 16));
  return { width: steps * 16, height: steps * 9 };
}
