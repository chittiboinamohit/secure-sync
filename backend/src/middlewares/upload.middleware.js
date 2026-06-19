import path from 'path';
import ApiError from '../utils/ApiError.js';

// 1. MIME-type Whitelist: Prevent uploading executable scripts (e.g. php, js, html) that can run on user machines
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain'];

// 2. Maximum payload size: Enforce a hard 5MB boundary to defend against disk depletion DoS attacks
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

// 3. Filename Sanitization: Override user-supplied names using random entropy to prevent Directory Traversal attacks
export const sanitizeUploadFilename = (originalName) => {
  const fileExt = path.extname(originalName).toLowerCase();
  // Strip potential traversal sequences (. / \)
  const cleanExt = fileExt.replace(/[^a-z0-9.]/g, '');
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  return `secure-upload-${uniqueSuffix}${cleanExt}`;
};

// 4. Content Validation: Inspects files and filters unsupported MIME formats
export const validateUploadMimeType = (mimeType) => {
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new ApiError(400, 'File type rejected. Only JPEG, PNG, GIF, PDF, and TXT files are authorized.');
  }
  return true;
};

export default {
  MAX_FILE_SIZE,
  sanitizeUploadFilename,
  validateUploadMimeType,
};
