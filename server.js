import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

async function callSmmProvider(apiUrl, apiKey, paramsObj) {
    if (!apiUrl || !apiKey) {
        throw new Error("Faltan apiUrl o apiKey del proveedor");
    }

    const body = new URLSearchParams({
        key: String(apiKey).trim(),
        ...paramsObj
    });

    const response = await fetch(String(apiUrl).trim(), {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "FF-ViralBoost-Server/1.0"
        },
        body: body.toString()
    });

    const rawText = await response.text();
    let data;
    try {
        data = JSON.parse(rawText);
    } catch {
        throw new Error("El proveedor devolvió una respuesta no válida");
    }

    if (!response.ok) {
        throw new Error(data?.error || `Error HTTP ${response.status} del proveedor`);
    }

    if (data && typeof data === "object" && !Array.isArray(data) && data.error) {
        throw new Error(String(data.error));
    }

    return data;
}

app.get("/", (req, res) => {
    res.json({ status: "ok", service: "FF ViralBoost SMM Proxy" });
});

// 1. Consultar saldo del proveedor SMM
app.post("/api/balance", async (req, res) => {
    try {
        const { apiUrl, apiKey } = req.body || {};
        const data = await callSmmProvider(apiUrl, apiKey, { action: "balance" });

        const balance = Number(data?.balance ?? 0);
        return res.json({
            balance: Number.isNaN(balance) ? 0 : balance,
            currency: data?.currency || "USD"
        });
    } catch (err) {
        console.error("Error /api/balance:", err.message);
        return res.status(400).json({ error: err.message || "Error al consultar saldo" });
    }
});

// 2. Traer servicios del proveedor SMM
app.post("/api/services", async (req, res) => {
    try {
        const { apiUrl, apiKey } = req.body || {};
        const data = await callSmmProvider(apiUrl, apiKey, { action: "services" });

        if (!Array.isArray(data)) {
            return res.status(400).json({ error: "El proveedor no devolvió una lista de servicios" });
        }

        return res.json(data);
    } catch (err) {
        console.error("Error /api/services:", err.message);
        return res.status(400).json({ error: err.message || "Error al traer servicios" });
    }
});

// 3. Crear / enviar un pedido al proveedor SMM
app.post("/api/order", async (req, res) => {
    try {
        const { apiUrl, apiKey, service, link, quantity } = req.body || {};

        if (!service || !link || !quantity) {
            return res.status(400).json({
                error: "Faltan datos del pedido (service, link o quantity)"
            });
        }

        const qtyNum = Number(quantity);
        if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
            return res.status(400).json({ error: "Cantidad inválida" });
        }

        const data = await callSmmProvider(apiUrl, apiKey, {
            action: "add",
            service: String(service).trim(),
            link: String(link).trim(),
            quantity: String(qtyNum)
        });

        if (!data?.order) {
            return res.status(400).json({
                error: data?.error || "El proveedor no devolvió un ID de orden"
            });
        }

        return res.json({
            order: String(data.order),
            raw: data
        });
    } catch (err) {
        console.error("Error /api/order:", err.message);
        return res.status(400).json({
            error: err.message || "Error al enviar el pedido al proveedor"
        });
    }
});

// 4. Consultar estado de un pedido en el proveedor SMM
app.post("/api/order-status", async (req, res) => {
    try {
        const { apiUrl, apiKey, orderId } = req.body || {};
        if (!orderId) {
            return res.status(400).json({ error: "Falta el ID de la orden (orderId)" });
        }

        const data = await callSmmProvider(apiUrl, apiKey, {
            action: "status",
            order: String(orderId).trim()
        });

        return res.json({
            status: data?.status || "Unknown",
            charge: data?.charge ?? null,
            start_count: data?.start_count ?? null,
            remains: data?.remains ?? null,
            currency: data?.currency || "USD"
        });
    } catch (err) {
        console.error("Error /api/order-status:", err.message);
        return res.status(400).json({ error: err.message || "Error al consultar estado del pedido" });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});
