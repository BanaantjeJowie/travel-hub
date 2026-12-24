import sharp from "sharp";
import exifr from "exifr";
import { writeFile, newKey, extFromName } from "./storage";

export const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;

const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/avif"]);
const VIDEO_MIMES = new Set(["video/mp4", "video/quicktime", "video/webm"]);

export type MediaKind = "PHOTO" | "VIDEO";

export function detectKind(mime: string): MediaKind | null {
  if (IMAGE_MIMES.has(mime)) return "PHOTO";
  if (VIDEO_MIMES.has(mime)) return "VIDEO";
  return null;
}

export type ProcessedMedia = {
  kind: MediaKind;
  storageKey: string;
  thumbKey: string | null;
  webKey: string | null;
  width: number | null;
  height: number | null;
  takenAt: Date | null;
  latitude: number | null;
  longitude: number | null;
};

export async function processUpload(
  buffer: Buffer,
  originalName: string,
  mime: string,
): Promise<ProcessedMedia> {
  const kind = detectKind(mime);
  if (!kind) throw new Error("Bestandstype niet ondersteund");

  const ext = extFromName(originalName) || (kind === "PHOTO" ? "jpg" : "mp4");
  const storageKey = newKey(kind === "PHOTO" ? "photos" : "videos", ext);
  await writeFile(storageKey, buffer);

  if (kind === "VIDEO") {
    return {
      kind,
      storageKey,
      thumbKey: null,
      webKey: null,
      width: null,
      height: null,
      takenAt: null,
      latitude: null,
      longitude: null,
    };
  }

  let width: number | null = null;
  let height: number | null = null;
  let takenAt: Date | null = null;
  let latitude: number | null = null;
  let longitude: number | null = null;

  try {
    const meta = await sharp(buffer).metadata();
    width = meta.width ?? null;
    height = meta.height ?? null;
  } catch {
    /* not a decodable image */
  }

  try {
    const exif = await exifr.parse(buffer, { gps: true, tiff: true, exif: true });
    if (exif) {
      if (exif.DateTimeOriginal instanceof Date) takenAt = exif.DateTimeOriginal;
      else if (exif.CreateDate instanceof Date) takenAt = exif.CreateDate;
      if (typeof exif.latitude === "number" && typeof exif.longitude === "number") {
        latitude = exif.latitude;
        longitude = exif.longitude;
      }
    }
  } catch {
    /* no exif */
  }

  const thumbKey = newKey("thumbs", "webp");
  const webKey = newKey("web", "webp");

  try {
    const thumb = await sharp(buffer)
      .rotate()
      .resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    await writeFile(thumbKey, thumb);

    const web = await sharp(buffer)
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    await writeFile(webKey, web);
  } catch {
    return { kind, storageKey, thumbKey: null, webKey: null, width, height, takenAt, latitude, longitude };
  }

  return { kind, storageKey, thumbKey, webKey, width, height, takenAt, latitude, longitude };
}
