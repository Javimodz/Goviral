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
    console.error("Error en Railway /api/services:", err);
    return res.status(500).json({ error: "No se pudo consultar el API del proveedor." });
  }
});

app.post("/api/balance", async (req, res) => {
  const apiUrl = (req.body?.apiUrl || process.env.SMM_API_URL || "").trim();
  const apiKey = (req.body?.apiKey || process.env.SMM_API_KEY || "").trim();

  if (!apiUrl || !apiKey) {
    return res.status(400).json({ error: "Falta la URL o la API Key del proveedor." });
  }

  try {
    const params = new URLSearchParams({
      key: apiKey,
      action: "balance"
    });

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString()
    });

    const data = await response.json();

    if (data?.error) {
      return res.status(400).json({ error: data.error });
    }

    const balance = Number(data?.balance ?? 0);
    return res.json({
      balance: Number.isNaN(balance) ? 0 : balance,
      currency: data?.currency || "USD"
    });
  } catch (err) {
    console.error("Error en Railway /api/balance:", err);
    return res.status(500).json({ error: "No se pudo consultar el saldo en el API." });
  }
});

app.post("/api/order", async (req, res) => {
  const apiUrl = (req.body?.apiUrl || process.env.SMM_API_URL || "").trim();
  const apiKey = (req.body?.apiKey || process.env.SMM_API_KEY || "").trim();
  const service = String(req.body?.service || "").trim();
  const link = String(req.body?.link || "").trim();
  const quantity = Number(req.body?.quantity || 0);

  if (!apiUrl || !apiKey || !service || !link || !quantity) {
    return res.status(400).json({ error: "Faltan datos para crear el pedido en el proveedor." });
  }

  try {
    const params = new URLSearchParams({
      key: apiKey,
      action: "add",
      service,
      link,
      quantity: String(quantity)
    });

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString()
    });

    const data = await response.json();

    if (data?.error) {
      return res.status(400).json({ error: data.error });
    }

    return res.json(data);
  } catch (err) {
    console.error("Error en Railway /api/order:", err);
    return res.status(500).json({ error: "Error enviando el pedido al proveedor SMM." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor Railway activo en puerto ${PORT}`);
});
