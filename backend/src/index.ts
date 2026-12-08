import "dotenv/config";
import app from "./app";

const port = Number(process.env.PORT ?? 3333);
if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
  throw new Error("Configure JWT_SECRET.");
}

app.listen(port, "0.0.0.0", () => {
  console.log(`Servidor rodando na porta ${port}`);
});
