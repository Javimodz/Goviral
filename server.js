import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ ok: true, service: "FF ViralBoost Railway Proxy" });
});

app.post("/api/services", async (req, res) => {
  const apiUrl = (req.body?.apiUrl || process.env.SMM_API_URL || "").trim();
  const apiKey = (req.body?.apiKey || process.env.SMM_API_KEY || "").trim();

  if (!apiUrl || !apiKey) {
    return res.status(400).json({ error: "Falta la URL o la API Key del proveedor." });
  }

  try {
    const params = new URLSearchParams({
      key: apiKey,
      action: "services"
    });

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString()
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: "El proveedor respondió con error." });
    }

    const data = await response.json();
    return res.json(data);
  } catch (err) {
    console.error("Error en Railway proxy:", err);
    return res.status(500).json({ error: "No se pudo consultar el API del proveedor." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor Railway activo en puerto ${PORT}`);
});
