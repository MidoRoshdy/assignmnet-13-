export const globalErrorHandler = (err, req, res, next) => {
  if (err.name === "CastError") {
    return res.status(404).json({
      success: false,
      message: "Invalid ID",
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === 11000) {
    const duplicatedField = Object.keys(err.keyPattern || {})[0];
    const message = duplicatedField
      ? `${duplicatedField} already exists`
      : "Duplicate value already exists";

    return res.status(400).json({
      success: false,
      message,
    });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
};
