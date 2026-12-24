import mongoose from "mongoose";

const toStatus = (err) => {
  if (
    err instanceof mongoose.Error.ValidationError ||
    err instanceof mongoose.Error.CastError
  ) {
    return 400;
  }
  // Only errors written for the client carry `expose`. Library errors, such as
  // Stripe's, also have a status code but must not reach the browser.
  return err.expose ? (err.status ?? 500) : 500;
};

// Express identifies error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  const status = toStatus(err);

  if (status >= 500) {
    console.error(
      JSON.stringify({
        level: "error",
        method: req.method,
        path: req.path,
        message: err.message,
        stack: err.stack,
      }),
    );
  }

  const message =
    status >= 500
      ? "Something went wrong on our side. Please try again."
      : err instanceof mongoose.Error
        ? "Some of the submitted values are not valid."
        : err.message;

  res.status(status).json({
    success: false,
    message,
    ...(err.errors && !(err instanceof mongoose.Error)
      ? { errors: err.errors }
      : {}),
  });
};
