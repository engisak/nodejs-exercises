import multer from 'multer';
import { isProduction } from '../config/env.js';

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: 'File is too large (max 2 MB)',
  LIMIT_FILE_COUNT: 'Only one file can be uploaded',
  LIMIT_UNEXPECTED_FILE: 'Send the image in a form-data field named "file"',
};

// Global error handler: 4 parameters, registered last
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
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.code === 11000) {
    status = 409;
    message = `${Object.keys(err.keyValue ?? { value: 1 })[0]} already exists`;
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  } else if (err.http_code) {
    // Cloudinary error
    status = err.http_code === 400 ? 400 : 502;
    message = status === 400 ? err.message : 'Image upload service failed';
    console.error('Cloudinary error:', err.message);
  }

  if (status >= 500 && status !== 502 && status !== 503) {
    console.error(err);
    message = 'Something went wrong';
  }

  res.status(status).json({
    success: false,
    status,
    message,
    ...(errors && { errors }),
    ...(!isProduction && status === 500 && { debug: err.message }), // dev only: helps debugging
  });
};
