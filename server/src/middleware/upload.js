import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
]);

// const storage = multer.diskStorage({
//   destination(_req, _file, cb) {
//     cb(null, UPLOADS_DIR);
//   },
//   filename(_req, file, cb) {
//     const ext = ALLOWED_MIME_TYPES.get(file.mimetype) || '.png';
//     cb(null, `${crypto.randomUUID()}${ext}`);
//   },
// });

const storage = process.env.CLOUDINARY_CLOUD_NAME
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination(_req, _file, cb) {
        cb(null, UPLOADS_DIR);
      },
      filename(_req, file, cb) {
        const ext = ALLOWED_MIME_TYPES.get(file.mimetype) || ".png";
        cb(null, `${crypto.randomUUID()}${ext}`);
      },
    });

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new AppError(
        400,
        "Only JPEG, PNG, WEBP, and GIF images are supported",
        "INVALID_FILE_TYPE",
      ),
    );
  }
  cb(null, true);
}

export const uploadImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 4,
  },
});
