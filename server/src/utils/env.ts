import dotenv from "dotenv";
import path from "path";
import fs from "fs";

export function loadEnv() {
  let currentDir = __dirname;
  
  // Traverse up the directory tree to find the closest .env file
  while (currentDir !== path.parse(currentDir).root) {
    const envPath = path.join(currentDir, ".env");
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      return;
    }
    currentDir = path.dirname(currentDir);
  }
  
  // Fallback to default dotenv behavior if not found in parent directories
  dotenv.config();
}
