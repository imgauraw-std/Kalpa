import AuditLog from "../models/AuditLog.js";

// Get audit logs of the authenticated user
const getAuditLogs = async (req, res) => {
  try {
    // 1. Pagination settings
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10),
    );

    const skip = (page - 1) * limit;

    // 2. Find audit logs belonging to the authenticated user
    const filter = {
      ownerId: req.user._id,
    };

    // 3. Fetch audit logs
    const auditLogs = await AuditLog.find(filter)
      .populate("actorId", "name")
      .populate("recordId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // 4. Count total audit logs
    const totalLogs = await AuditLog.countDocuments(filter);

    // 5. Return audit logs
    return res.status(200).json({
      data: auditLogs,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalLogs / limit),
        totalLogs,
        limit,
      },
    });
  } catch (error) {
    console.error("Get Audit Logs Error:", error);

    return res.status(500).json({
      message: "Something went wrong while fetching audit logs.",
    });
  }
};

export { getAuditLogs };
