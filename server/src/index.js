import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { ensureSeedAssets } from "./seed/seed.js";

async function start() {
  try {
    ensureSeedAssets();
    await connectDB(env.mongodbUri);
    console.log(`Connected to MongoDB at ${env.mongodbUri}`);

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`Pulse API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

start();
