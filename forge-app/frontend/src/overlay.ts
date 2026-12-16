import type { SamRegion } from "./types";

// Box mapping copied from the API's sam.ts fitBoxToContain so the overlay
// matches the server's coordinate space exactly.
const CONTAIN_RATIO = 16 / 9;

export function fitBoxToContain(box: SamRegion): {
  left: number;
  top: number;
  width: number;
  height: number;
} {
  const ratio =
    box.fw > 0 && box.fh > 0 ? box.fw / box.fh : CONTAIN_RATIO;
  if (ratio >= CONTAIN_RATIO) {
    const height = CONTAIN_RATIO / ratio;
    const offsetY = (1 - height) / 2;
    return {
      left: box.x,
      top: offsetY + box.y * height,
      width: box.w,
      height: box.h * height,
    };
  }
  const width = ratio / CONTAIN_RATIO;
  const offsetX = (1 - width) / 2;
  return {
    left: offsetX + box.x * width,
    top: box.y,
    width: box.w * width,
    height: box.h,
  };
}
