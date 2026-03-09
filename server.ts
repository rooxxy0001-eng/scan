import express from "express";
import { createServer as createViteServer } from "vite";
import net from "net";
import dns from "dns";
import { promisify } from "util";

const resolveAny = promisify(dns.resolveAny);
const lookup = promisify(dns.lookup);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API: Port Scan
  app.post("/api/scan/ports", async (req, res) => {
    const { target, ports } = req.body; // ports is an array of numbers
    if (!target || !Array.isArray(ports)) {
      return res.status(400).json({ error: "Target and ports array required" });
    }

    const results = [];
    
    // Scan ports sequentially or in small batches to avoid overwhelming the system
    for (const port of ports) {
      const result = await new Promise((resolve) => {
        const socket = new net.Socket();
        const start = Date.now();
        
        socket.setTimeout(2000); // 2 second timeout

        socket.on("connect", () => {
          const duration = Date.now() - start;
          socket.destroy();
          resolve({ port, status: "open", duration });
        });

        socket.on("timeout", () => {
          socket.destroy();
          resolve({ port, status: "timeout" });
        });

        socket.on("error", (err) => {
          socket.destroy();
          resolve({ port, status: "closed" });
        });

        socket.connect(port, target);
      });
      results.push(result);
    }

    res.json({ results });
  });

  // API: DNS Lookup
  app.post("/api/scan/dns", async (req, res) => {
    const { target } = req.body;
    if (!target) {
      return res.status(400).json({ error: "Target required" });
    }

    try {
      const records = await resolveAny(target).catch(() => []);
      const ipLookup = await lookup(target).catch(() => ({ address: "N/A" }));
      
      res.json({ 
        target,
        ip: ipLookup.address,
        records 
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile("dist/index.html", { root: "." });
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
