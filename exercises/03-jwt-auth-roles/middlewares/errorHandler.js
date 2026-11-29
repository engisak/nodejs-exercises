// Global error handler: must have 4 parameters and be registered last
export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors;

  if (err.name === 'ValidationError') {
    // Schema rules failed (required, minlength, enum, email format)
    status = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => e.message);
  } else if (err.code === 11000) {
    // Unique index violated (e.g. two requests registering the same email at once)
    status = 409;
    message = 'Email already in use';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  }

  if (status === 500) {
    console.error(err); // log details on the server
    message = 'Something went wrong'; // never leak internal details to the client
  }

  res.status(status).json({ success: false, status, message, ...(errors && { errors }) });
};
