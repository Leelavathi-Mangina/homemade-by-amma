const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const requestedStatus = err.statusCode || err.status;

  const statusCode =
    Number.isInteger(requestedStatus) &&
    requestedStatus >= 400 &&
    requestedStatus <= 599
      ? requestedStatus
      : 500;

  const clientMessages = {
    400: "Invalid request",
    401: "Not authorized",
    403: "Access denied",
    404: "Resource not found",
    409: "Request conflicts with current state",
    413: "Request is too large",
    415: "Unsupported content type",
    422: "Invalid request data",
    429: "Too many requests. Please try again later.",
  };

  if (statusCode >= 500) {
    console.error("Internal API error:", statusCode);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal Server Error. Please try again later."
        : clientMessages[statusCode] || "Request could not be completed",
    data: null,
  });
};

module.exports = errorHandler;
