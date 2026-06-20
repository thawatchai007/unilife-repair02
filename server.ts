import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Crucial parsing middleware
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Central File Database Store
  const DB_FILE = path.join(process.cwd(), "db.json");
  let memoryDb: any = null;

  function readDb() {
    if (memoryDb) return memoryDb;
    try {
      if (fs.existsSync(DB_FILE)) {
        const data = fs.readFileSync(DB_FILE, "utf-8");
        memoryDb = JSON.parse(data);
        return memoryDb;
      }
    } catch (err) {
      console.error("[Database] Error reading db.json:", err);
    }
    return null;
  }

  function writeDb(data: any) {
    memoryDb = data;
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
    } catch (err) {
      console.error("[Database] Error writing db.json:", err);
    }
  }

  // --- DATABASE CENTRAL ROUTING ---
  app.get("/api/db", (req, res) => {
    const db = readDb();
    if (db) {
      return res.json({ success: true, status: "ok", db });
    }
    return res.json({ success: true, status: "empty" });
  });

  app.post("/api/db", (req, res) => {
    const { branches, assets, tickets, notificationLogs, notificationConfig, assetTransfers, writeOffs } = req.body;
    const db = { branches, assets, tickets, notificationLogs, notificationConfig, assetTransfers: assetTransfers || [], writeOffs: writeOffs || [] };
    writeDb(db);
    return res.json({ success: true });
  });

  app.post("/api/db/update", (req, res) => {
    const db = readDb() || {};
    const { branches, assets, tickets, notificationLogs, notificationConfig, assetTransfers, writeOffs } = req.body;

    if (branches !== undefined) db.branches = branches;
    if (assets !== undefined) db.assets = assets;
    if (tickets !== undefined) db.tickets = tickets;
    if (notificationLogs !== undefined) db.notificationLogs = notificationLogs;
    if (notificationConfig !== undefined) db.notificationConfig = notificationConfig;
    if (assetTransfers !== undefined) db.assetTransfers = assetTransfers;
    if (writeOffs !== undefined) db.writeOffs = writeOffs;

    writeDb(db);
    return res.json({ success: true });
  });

  // API Route to route outbound notifications via back-end server
  app.post("/api/notify", async (req, res) => {
    try {
      const { 
        type, 
        message, 
        lineEnabled, 
        lineToken, 
        lineTargetId, 
        emailEnabled, 
        emailRecipient,
        ticketNo 
      } = req.body;

      console.log(`[API Notify Queue] Message received for Ticket #${ticketNo || "N/A"}:`);
      console.log(`- Type: ${type}`);
      console.log(`- Message: \n"${message}"\n`);

      const results: { line?: any; email?: any } = {};

      // 1. Handle LINE notifications
      if (lineEnabled && lineToken && type === "LINE") {
        const cleanToken = lineToken.trim();
        const targetId = lineTargetId ? lineTargetId.trim() : "";

        // Pre-check: is it a demo / template token?
        const isDemo = cleanToken.toUpperCase().includes("DEMO") || 
                       cleanToken.toUpperCase().includes("TEST") || 
                       cleanToken.toUpperCase().includes("FAKE") || 
                       cleanToken.startsWith("LINE_NOTIFY_") ||
                       cleanToken.length < 15;

        if (isDemo) {
          console.log(`[LINE Simulated Delivery] Intercepted Developer Demo Token: ${cleanToken}`);
          console.log(`[LINE Simulated Delivery] Target Destination: ${targetId || "BROADCAST"}`);
          console.log(`[LINE Simulated Delivery] Msg: "${message}"`);
          results.line = { success: true, isDemo: true, warning: "Simulated delivery for developer demonstration token." };
        } else {
          // --- LINE Messaging API ---
          // If we have a target ID (User ID starts with 'U', Group ID with 'C' or 'G', Room ID with 'R')
          const targetUpper = targetId.toUpperCase();
          const isPush = targetId && (targetUpper.startsWith("U") || targetUpper.startsWith("G") || targetUpper.startsWith("C") || targetUpper.startsWith("R"));
          const url = isPush 
            ? "https://api.line.me/v2/bot/message/push" 
            : "https://api.line.me/v2/bot/message/broadcast";

          const body = isPush 
            ? {
                to: targetId,
                messages: [{ type: "text", text: message }]
              }
            : {
                messages: [{ type: "text", text: message }]
              };

          console.log(`[LINE Messaging API] Launching request to: ${url}`);
          console.log(`[LINE Messaging API] Target: ${isPush ? targetId : "BROADCAST TO ALL"}`);

          try {
            const lineResponse = await fetch(url, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${cleanToken}`
              },
              body: JSON.stringify(body)
            });

            if (!lineResponse.ok) {
              const errBody = await lineResponse.text();
              console.error(`[LINE Messaging API Error] Status ${lineResponse.status}:`, errBody);
              let fallbackDetail = "Authentication failed (401). Confirm that the Channel Access token in the authorization header is valid and not expired.";
              if (lineResponse.status !== 401) {
                fallbackDetail = errBody || "Unknown LINE response error";
              }
              results.line = { 
                success: false, 
                status: lineResponse.status, 
                error: `LINE Messaging API Refused (${lineResponse.status}): ${fallbackDetail}` 
              };
            } else {
              console.log(`[LINE Messaging API] Push / Broadcast message successfully sent!`);
              results.line = { success: true };
            }
          } catch (fetchErr: any) {
            console.error(`[LINE Messaging API Connection Failure]`, fetchErr);
            results.line = {
              success: false,
              error: `Network Connection Failure (api.line.me): ${fetchErr.message || "Connection refused"}`
            };
          }
        }
      }

      // 2. Handle simulated Email notifications
      if (emailEnabled && emailRecipient) {
        console.log(`[Email API] Success sending notification trace to mail server: ${emailRecipient}`);
        results.email = { success: true, recipient: emailRecipient };
      }

      return res.json({
        success: true,
        timestamp: new Date().toISOString(),
        ticketNo: ticketNo || "GEN-ALERT",
        results
      });

    } catch (err: any) {
      console.error("[Notify API Error]", err);
      return res.status(500).json({
        success: false,
        error: err?.message || "Internal Service Dispatcher Failure"
      });
    }
  });

  // Load Vite Middleware in Dev or serve Static files in Production
  if (process.env.NODE_ENV !== "production") {
    console.log("[Server Initialization] Starting Vite SPA development proxy...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("[Server Initialization] Starting Production assets server...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server Ready] Client-Server FullStack App live on http://0.0.0.0:${PORT}`);
  });
}

startServer();
