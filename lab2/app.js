const { createServer } = require("node:http");
const config = require("./config");

let DEVICES = [
  { id: 1, device: "Smart Lamp",       status: "on",  room: "Kitchen"     },
  { id: 2, device: "Smart Thermostat", status: "off", room: "Living Room" },
  { id: 3, device: "Smart Lock",       status: "on",  room: "Entrance"    },
];

const ALLOWED_STATUSES = ["on", "off"];
const START_TIME = Date.now();

function log(method, path, status) {
  const level = status >= 500 ? "ERROR" : status >= 400 ? "WARN" : "INFO";

  if (!config.IS_DEVELOPMENT && status < 400) return;

  const line = `${new Date().toISOString()} | ${level} | ${method} | ${path} | ${status}`;
  const stream = status >= 400 ? process.stderr : process.stdout;
  stream.write(line + "\n");
}

function gracefulShutdown(signal) {
  process.stdout.write(`\nОтримано сигнал ${signal}. Починаємо graceful shutdown...\n`);

  const timeout = setTimeout(() => {
    process.stderr.write("Timeout: сервер не закрився за 10 секунд. Примусове завершення.\n");
    process.exit(1);
  }, 10_000);

  server.close((err) => {
    clearTimeout(timeout);
    if (err) {
      process.stderr.write(`Помилка при закритті сервера: ${err.message}\n`);
      process.exit(1);
    }
    process.stdout.write("Сервер успішно закрито.\n");
    process.exit(0);
  });
}

process.on("uncaughtException", (err) => {
  process.stderr.write(`${new Date().toISOString()} | ERROR | uncaughtException | ${err.message}\n`);
  gracefulShutdown("uncaughtException");
});

process.on("unhandledRejection", (reason) => {
  const msg = reason instanceof Error ? reason.message : String(reason);
  process.stderr.write(`${new Date().toISOString()} | ERROR | unhandledRejection | ${msg}\n`);
  gracefulShutdown("unhandledRejection");
});

process.on("SIGINT",  () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

const server = createServer((req, res) => {
  const method = req.method;
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname.replace(/\/$/, "") || "/";

  res.setHeader("Content-Type", "application/json; charset=utf-8");

  const send = (status, body) => {
    res.statusCode = status;
    res.end(JSON.stringify(body));
    log(method, pathname, status);
  };

  if (method === "GET" && pathname === "/health") {
    return send(200, {
      pid:         process.pid,
      nodeVersion: process.version,
      platform:    process.platform,
      uptime:      process.uptime(),
      memoryUsage: process.memoryUsage(),
    });
  }

  if (method === "GET" && pathname === "/devices") {
    const room = parsedUrl.searchParams.get("room");
    let results = [...DEVICES];
    if (room) {
      results = results.filter(
        (d) => d.room.toLowerCase() === room.toLowerCase()
      );
    }
    return send(200, { count: results.length, items: results });
  }

  if (method === "GET" && pathname.match(/^\/devices\/\d+$/)) {
    const id = parseInt(pathname.split("/")[2]);
    const device = DEVICES.find((d) => d.id === id);
    if (!device) return send(404, { error: "Device not found" });
    return send(200, device);
  }

  if (method === "POST" && pathname === "/devices") {
    let body = "";
    req.on("data", (chunk) => { body += chunk.toString(); });
    req.on("end", () => {
      let data;
      try { data = JSON.parse(body); }
      catch { return send(400, { error: "Invalid JSON" }); }

      if (!data.device || typeof data.device !== "string" || !data.device.trim())
        return send(400, { error: "'device' is required and must be a non-empty string" });

      if (!data.room || typeof data.room !== "string" || !data.room.trim())
        return send(400, { error: "'room' is required and must be a non-empty string" });

      if (data.status !== undefined && !ALLOWED_STATUSES.includes(data.status))
        return send(400, { error: `'status' must be one of: ${ALLOWED_STATUSES.join(", ")}` });

      const nextId = DEVICES.length > 0 ? DEVICES[DEVICES.length - 1].id + 1 : 1;
      const newDevice = {
        id: nextId,
        device: data.device.trim(),
        status: data.status || "off",
        room:   data.room.trim(),
      };
      DEVICES.push(newDevice);
      send(201, { message: "Created", device: newDevice });
    });
    return;
  }

  if (method === "PATCH" && pathname.match(/^\/devices\/\d+$/)) {
    const id = parseInt(pathname.split("/")[2]);
    let body = "";
    req.on("data", (chunk) => { body += chunk.toString(); });
    req.on("end", () => {
      let data;
      try { data = JSON.parse(body); }
      catch { return send(400, { error: "Invalid JSON" }); }

      if (data.id !== undefined)
        return send(400, { error: "Updating 'id' is not allowed" });

      if (Object.keys(data).length === 0)
        return send(400, { error: "Request body must contain at least one field to update" });

      if (data.device !== undefined && (typeof data.device !== "string" || !data.device.trim()))
        return send(400, { error: "'device' must be a non-empty string" });

      if (data.room !== undefined && (typeof data.room !== "string" || !data.room.trim()))
        return send(400, { error: "'room' must be a non-empty string" });

      if (data.status !== undefined && !ALLOWED_STATUSES.includes(data.status))
        return send(400, { error: `'status' must be one of: ${ALLOWED_STATUSES.join(", ")}` });

      const index = DEVICES.findIndex((d) => d.id === id);
      if (index === -1) return send(404, { error: "Device not found" });

      DEVICES[index] = { ...DEVICES[index], ...data, id: DEVICES[index].id };
      send(200, { message: "Updated", device: DEVICES[index] });
    });
    return;
  }

  if (method === "DELETE" && pathname.match(/^\/devices\/\d+$/)) {
    const id = parseInt(pathname.split("/")[2]);
    const originalLength = DEVICES.length;
    DEVICES = DEVICES.filter((d) => d.id !== id);

    if (DEVICES.length < originalLength)
      return send(200, { message: "Device removed from network" });

    return send(404, { error: "Device not found" });
  }

  send(404, { error: "Route not found" });
});

server.listen(config.PORT, config.HOSTNAME, () => {
  process.stdout.write(
    `Server running at http://${config.HOSTNAME}:${config.PORT}/ [${config.NODE_ENV}]\n`
  );
});
