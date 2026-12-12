export function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const duplicate = err.code === "23505";
  const status = duplicate
    ? 409
    : err.code === "LIMIT_FILE_SIZE"
      ? 413
      : err.status ||
        (["22P02", "22003"].includes(err.code) || err.name === "MulterError"
          ? 400
          : 500);
  if (status >= 500) console.error(req.method, req.path, err.code || err.name);
  res.status(status).json({
    error: duplicate
      ? "That record already exists."
      : status >= 500 && !err.status
        ? "Service temporarily unavailable. Please try again."
        : err.code === "LIMIT_FILE_SIZE"
          ? "PDF exceeds 20 MB."
          : err.message,
  });
}
