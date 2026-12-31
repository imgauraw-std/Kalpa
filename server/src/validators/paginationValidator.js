const validatePagination = (req, res, next) => {
  const { page, limit } = req.query;

  // Validate page number
  if (page !== undefined && (!/^\d+$/.test(page) || Number(page) < 1)) {
    return res.status(400).json({
      success: false,
      message: "Page must be a positive integer.",
    });
  }

  // Validate limit
  if (
    limit !== undefined &&
    (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100)
  ) {
    return res.status(400).json({
      success: false,
      message: "Limit must be an integer between 1 and 100.",
    });
  }

  next();
};

export { validatePagination };
