import { v2 as cloudinary } from 'cloudinary';
import { AppError } from '../utils/errorHandler.js';

let configured = false;

function ensureConfigured() {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
}

/**
 * Uploads a file buffer to Cloudinary as a "raw" resource (PDF, DOCX, TXT).
 * Returns { url, publicId, originalName }.
 */
export function uploadBuffer(file, folder) {
  ensureConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        folder: `hirelens/${folder}`,
        // Raw files keep their extension only if it is part of the public id.
        use_filename: true,
        unique_filename: true,
        filename_override: file.originalname,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName: file.originalname,
        });
      },
    );
    stream.end(file.buffer);
  });
}

export async function deleteFile(publicId) {
  if (!publicId) return;
  ensureConfigured();
  await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
}

/**
 * Downloads a file we stored earlier ({ url, originalName }) back into memory,
 * shaped like a multer file, so a saved JD or resume can be analysed again.
 * The URL always comes from our own database, never from the request.
 */
export async function downloadFile(saved) {
  let response;
  try {
    response = await fetch(saved.url, { signal: AbortSignal.timeout(20_000) });
  } catch {
    response = null;
  }
  if (!response?.ok) {
    throw new AppError('Could not open the saved file. Please upload it again.', 502);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return { buffer, originalname: saved.originalName || 'document.pdf', size: buffer.length };
}
