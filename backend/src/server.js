import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import { initAI } from "./config/ai.js";
import { initSocket } from "./config/socket.js";
import registerSocketServer from "./sockets/index.js";
import masterRouter from "./routes/index.js";
import errorHandler from "./middlewares/error.middleware.js";

dotenv.config();

connectDB();
initAI();

const app = express();

// Enable Cross-Origin Resource Sharing (CORS) for frontend client on port 5173
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

// Mount the unified master router containing all route modules (auth, documents, ai, conversations)
app.use("/api", masterRouter);

// Attach the global production-grade JSON error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5001;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Bootstrap Socket.IO server safely
initSocket(server)
  .then((io) => {
    registerSocketServer(io);
  })
  .catch((err) => {
    console.error("Failed to initialize Socket.IO server:", err);
  });
