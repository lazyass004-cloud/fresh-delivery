import app from "./app.js";
import { initDatabase } from "./src/config/initDb.js";

const PORT = process.env.PORT || 5000;

await initDatabase();

app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});

