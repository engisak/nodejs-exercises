// Global error handler: must have 4 parameters and be registered last
export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;

  if (err.name === 'CastError') {
    status = 400; // e.g. GET /products/abc
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  }

  if (status === 500) {
    console.error(err); // full details stay on the server
    message = 'Something went wrong';
  }

  res.status(status).json({ success: false, message, status });
};
