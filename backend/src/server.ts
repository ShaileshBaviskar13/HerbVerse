
import "dotenv/config";

import app from "./app.js";

import {
  connectDatabase
} from "./config/database.js";

import { authConfig } from "./config/auth.js";

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    // Validate JWT configuration at startup
    void authConfig.accessSecret;

    await connectDatabase();

    app.listen(PORT, () => {
      console.log(
        `HerbVerse API running on port ${PORT}`
      );
    });

  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

void startServer();
