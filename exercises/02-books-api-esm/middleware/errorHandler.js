// Central error handler: every controller calls next(err) and ends up here.
const errorHandler = (err, req, res, next) => {
  // Schema validation failed (e.g. missing title/author)
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  // Invalid ObjectId, e.g. GET /books/abc
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}: ${err.value}` });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }

  console.error(err);
  res.status(500).json({ message: 'Server error' });
};

export default errorHandler;
