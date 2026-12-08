function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: details[0] || 'Validation failed.', errors: details });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path} identifier.` });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ message: `A record with this ${field} already exists.` });
  }

  const status = err.statusCode || 500;
  const message = status >= 500 ? 'Internal server error.' : err.message;
  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(err);
  }
  return res.status(status).json({ message });
}

module.exports = errorHandler;
