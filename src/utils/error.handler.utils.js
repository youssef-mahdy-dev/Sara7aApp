export const globalErrorHandler = (err, req, res, next) => {
  const status = err.cause || 500;

  const isDev = process.env.NODE_ENV === "development";

  return res.status(status).json({
    message: "Something went wrong",
    error: isDev ? err.message : undefined,
    stack: isDev ? err.stack : undefined,
  });
};
