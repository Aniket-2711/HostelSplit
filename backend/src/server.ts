
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import "./config/supabase";
import groupsRouter from "./routes/groups";
import ledgerRouter from "./routes/ledger";

dotenv.config();

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL ?? "http://localhost:3000"
}));

app.use(express.json());
app.use("/api/groups/:id", ledgerRouter);
app.use("/api/groups", groupsRouter);

const PORT = process.env.PORT || 5000;

// Backend health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HostelSplit backend is running!",
  });
});

// Supabase reachability check: needs no user token and reads no tables
app.get("/api/health/db", async (req, res) => {
  try {
    const response = await fetch(`${process.env.SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY! },
    });
    res.status(response.ok ? 200 : 503).json({ success: response.ok });
  } catch {
    res.status(503).json({ success: false });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`HostelSplit backend running on port ${PORT}`);
});
