/** Rules for cropping a picture inside a fixed frame: the picture always covers the frame. */
export type CropView = { zoom: number; x: number; y: number; turns: number };
export type Size = { width: number; height: number };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
/** Frame shapes used around the app (width / height). */
export const CROP_SQUARE = 1;
export const CROP_COVER = 4 / 3;
export const CROP_POSTER = 16 / 9;

/** The picture's size as seen after quarter turns. */
export function turnedSize(image: Size, turns: number): Size {
  return turns % 2 === 0 ? image : { width: image.height, height: image.width };
}

/** Screen pixels per picture pixel: at zoom 1 the picture just covers the frame. */
export function cropScale(image: Size, frame: Size, view: Pick<CropView, "zoom" | "turns">): number {
  const turned = turnedSize(image, view.turns);
  return Math.max(frame.width / turned.width, frame.height / turned.height) * view.zoom;
}

/** Keeps zoom in range and the picture over the whole frame, so no empty edge can be saved. */
export function clampCrop(image: Size, frame: Size, view: CropView): CropView {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number.isFinite(view.zoom) ? view.zoom : MIN_ZOOM));
  const turns = ((Math.round(view.turns) % 4) + 4) % 4;
  const turned = turnedSize(image, turns);
  const scale = cropScale(image, frame, { zoom, turns });
  const maxX = Math.max(0, (turned.width * scale - frame.width) / 2);
  const maxY = Math.max(0, (turned.height * scale - frame.height) / 2);
  return { zoom, turns, x: Math.min(maxX, Math.max(-maxX, view.x)), y: Math.min(maxY, Math.max(-maxY, view.y)) };
}

/** Size of the saved picture: the frame's shape, never wider than `maxWidth` nor sharper than the source. */
export function cropOutputSize(image: Size, frame: Size, view: CropView, maxWidth: number): Size {
  const sourceWidth = frame.width / cropScale(image, frame, view);
  const width = Math.max(1, Math.round(Math.min(maxWidth, sourceWidth)));
  return { width, height: Math.max(1, Math.round((width * frame.height) / frame.width)) };
}
