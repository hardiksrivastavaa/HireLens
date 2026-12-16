import multer from 'multer';
import { MAX_FILE_SIZE } from '../utils/validators.js';

// Files stay in memory: they go to Gemini first and to Cloudinary only if the AI succeeds.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 2 },
});

export const comparisonUpload = upload.fields([
  { name: 'jdFile', maxCount: 1 },
  { name: 'resumeFile', maxCount: 1 },
]);
