import bcrypt from "bcryptjs";
import { query, initDatabase } from "./src/db/connection.js";

async function seed() {
  console.log("Inicializando base de datos...");
  await initDatabase();

  const username = "mateoadann";
  const password = "TecniciaTecnicia123";
  const id = "user_" + Date.now();
  const hash = bcrypt.hashSync(password, 10);

  await query(
    "INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?) ON CONFLICT (username) DO NOTHING",
    [id, username, hash]
  );

  console.log("Seed completado: usuario y unidades creados");
}

seed().catch((err) => {
  console.error("Error en seed:", err);
  process.exit(1);
});
