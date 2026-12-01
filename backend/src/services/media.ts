import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "../db";
import { sniffImage, ALLOWED_EXT } from "../utils/imageSniff";
import { badRequest } from "../utils/errors";

/** Validates extension, declared MIME, size and actual bytes; stores under a generated name (never the user's). */
export async function saveImage(file: { buffer: Buffer; originalname: string; mimetype: string; size: number }, uploadDir: string, maxBytes: number, uploadedById?: string, altText?: string) {
  const ext = path.extname(file.originalname).slice(1).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) throw badRequest("Only JPG, PNG or WebP images are allowed");
  if (file.size > maxBytes) throw badRequest("Image is too large");
  const kind = sniffImage(file.buffer);
  if (!kind) throw badRequest("File content is not a valid JPG, PNG or WebP image");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype) || file.mimetype !== kind.mime) throw badRequest("File type does not match its content");
  const filename = `${randomUUID()}.${kind.ext}`;
  const root = path.resolve(uploadDir);
  await fs.mkdir(root, { recursive: true });
  const target = path.join(root, filename);
  if (path.dirname(target) !== root) throw badRequest("Invalid path");
  await fs.writeFile(target, file.buffer, { mode: 0o644, flag: "wx" });
  const safeOriginal = path.basename(file.originalname).replace(/[^\w.\- ]/g, "_").slice(0, 120);
  return prisma.mediaAsset.create({ data: { filename, originalName: safeOriginal, mimeType: kind.mime, sizeBytes: file.size, uploadedById, altText: altText?.slice(0, 200) } });
}
export const publicMediaUrl = (filename: string) => `/uploads/${filename}`;
