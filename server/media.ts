import { getDeployStore, getStore } from "@netlify/blobs";
import { HttpError } from "./validate.js";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;

/**
 * Production uploads must survive future production deployments, so they use a
 * site-wide store. Preview/branch/dev uploads are isolated to their deploy so
 * a test environment cannot overwrite or delete production media.
 */
export const mediaStore = (deployContext = "production") =>
  deployContext === "production" ? getStore("portfolio-media") : getDeployStore("portfolio-media");

const TYPES: Record<string, { ext: string; kind: "image" | "document" }> = {
  "image/jpeg": { ext: "jpg", kind: "image" },
  "image/png": { ext: "png", kind: "image" },
  "image/webp": { ext: "webp", kind: "image" },
  "image/gif": { ext: "gif", kind: "image" },
  "image/avif": { ext: "avif", kind: "image" },
  "application/pdf": { ext: "pdf", kind: "document" },
};

/** Detects the real file type from its first bytes. SVG and HTML are never accepted. */
export function sniffType(bytes: Uint8Array): string | null {
  const b = bytes;
  const ascii = (start: number, len: number) => String.fromCharCode(...b.slice(start, start + len));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 3) === "PNG") return "image/png";
  if (ascii(0, 4) === "GIF8") return "image/gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "image/webp";
  if (ascii(4, 4) === "ftyp" && /^avi[fs]$/.test(ascii(8, 4))) return "image/avif";
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  return null;
}

export async function readUpload(file: unknown) {
  if (!file || typeof file === "string" || typeof (file as Blob).arrayBuffer !== "function") {
    throw new HttpError(400, "Choose a file to upload.");
  }
  const blob = file as File;
  if (blob.size === 0) throw new HttpError(400, "The selected file is empty.");
  if (blob.size > MAX_IMAGE_BYTES) throw new HttpError(413, "Files must be 4 MB or smaller. Try exporting the image at a smaller size.");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const contentType = sniffType(bytes);
  if (!contentType) throw new HttpError(415, "Only JPG, PNG, WebP, AVIF and GIF images, or PDF documents (for your resume), can be uploaded.");
  const info = TYPES[contentType];
  const filename = (blob.name || `upload.${info.ext}`).replace(/[^\w.\- ]+/g, "").slice(0, 120) || `upload.${info.ext}`;
  return { bytes, contentType, ext: info.ext, kind: info.kind, filename, size: blob.size };
}

export const mediaUrl = (blobKey: string) => `/media/${blobKey}`;
export const mediaTag = (blobKey: string) => `media-${blobKey.replace(/[^A-Za-z0-9-]/g, "-")}`;
