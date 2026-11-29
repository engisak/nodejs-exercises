// Create an Error that carries an HTTP status code for the global error handler
export const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};
