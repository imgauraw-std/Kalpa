import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import recordRoutes from "./routes/recordRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import errorMiddleware from "./middlewares/errorMiddleware.js";

const app = express();

// Middlewares
const allowedOrigins = [process.env.CLIENT_URL, "http://localhost:5173"].filter(
  Boolean,
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use(
  express.urlencoded({
    extended: true,
    limit: "100kb",
  }),
);

// Health Check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "REVERTLY API is running",
  });
});

// Authentication Routes
app.use("/api/auth", authRoutes);

// Record Routes
app.use("/api/records", recordRoutes);

// Audit Log Routes
app.use("/api/audit-logs", auditRoutes);

// Centralized Error Handling
app.use(errorMiddleware);

export default app;
