import multer from 'multer';

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: 'File is too large (max 2 MB)',
  LIMIT_FILE_COUNT: 'Only one file can be uploaded',
  LIMIT_UNEXPECTED_FILE: 'Unexpected field: send the image in a form-data field named "file"',
};

// Global error handler: must have 4 parameters and be registered last
export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors;

  if (err instanceof multer.MulterError) {
    status = 400;
    message = MULTER_MESSAGES[err.code] || err.message;
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => e.message);
  } else if (err.code === 11000) {
    status = 409;
    message = 'Email already in use';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.http_code) {
    // Error returned by Cloudinary (e.g. wrong API key, rejected format)
    status = err.http_code === 400 ? 400 : 502;
    message = status === 400 ? err.message : 'Image upload service failed';
    console.error('Cloudinary error:', err.message);
  }

  if (status === 500) {
    console.error(err);
    message = 'Something went wrong';
  }

  res.status(status).json({ success: false, status, message, ...(errors && { errors }) });
};
