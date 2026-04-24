import "dotenv/config";
import { createApp } from "./app.js";

const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

async function main() {
  const app = await createApp();

  app.listen(PORT, () => {
    console.log(`habit-grid API corriendo en http://localhost:${PORT}`);
    console.log(`CORS habilitado para: ${FRONTEND_URL}`);
  });
}

main().catch((err) => {
  console.error("Error al iniciar:", err);
  process.exit(1);
});
