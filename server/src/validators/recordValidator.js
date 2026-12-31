const validateCreateRecord = (req, res, next) => {
  const { name, data } = req.body;

  // Validate record name
  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      success: false,
      message: "Record name is required.",
    });
  }

  if (name.trim().length > 100) {
    return res.status(400).json({
      success: false,
      message: "Record name cannot exceed 100 characters.",
    });
  }

  // Validate record data
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return res.status(400).json({
      success: false,
      message: "Record data must be a valid JSON object.",
    });
  }

  // All validations passed
  next();
};

export { validateCreateRecord };
