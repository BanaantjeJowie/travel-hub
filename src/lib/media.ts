import sharp from "sharp";
import exifr from "exifr";
import { writeFile, newKey, extFromName } from "./storage";

export const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;

const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/avif"]);
const VIDEO_MIMES = new Set(["video/mp4", "video/quicktime", "video/webm"]);

export type MediaKind = "PHOTO" | "VIDEO";

function ascii(buf: Buffer, start: number, end: number): string {
  return buf.subarray(start, end).toString("latin1");
}

/** Detect the real MIME type from file bytes instead of trusting the client-supplied value. */
export function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && ascii(buf, 1, 4) === "PNG") return "image/png";
  if (ascii(buf, 0, 4) === "RIFF" && ascii(buf, 8, 12) === "WEBP") return "image/webp";
  if (ascii(buf, 0, 4) === "GIF8") return "image/gif";
  if (ascii(buf, 4, 8) === "ftyp") {
    const major = ascii(buf, 8, 12);
    if (["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(major)) return "image/heic";
    if (major === "avif" || major === "avis") return "image/avif";
    if (major === "qt  ") return "video/quicktime";
    if (["isom", "iso2", "mp41", "mp42", "M4V ", "avc1", "3gp4", "3gp5"].includes(major)) return "video/mp4";
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm";
  return null;
}

/** True when the sniffed real type is an image that Sharp can process. */
export function isImageBuffer(buf: Buffer): boolean {
  return ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic"].includes(sniffMime(buf) ?? "");
}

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
  const sniffed = sniffMime(buffer);
  const kind = detectKind(mime);
  if (!kind) throw new Error("Bestandstype niet ondersteund");
  if (!sniffed || detectKind(sniffed) !== kind) {
    throw new Error("Bestandsinhoud komt niet overeen met het bestandstype");
  }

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
