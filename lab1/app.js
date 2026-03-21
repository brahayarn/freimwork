const { createServer } = require("node:http");

let DEVICES = [
  { id: 1, device: "Smart Lamp", status: "on", room: "Kitchen" },
  { id: 2, device: "Smart Thermostat", status: "off", room: "Living Room" },
  { id: 3, device: "Smart Lock", status: "on", room: "Entrance" },
];

const PORT = process.env.PORT || 3000;
const HOSTNAME = process.env.HOSTNAME || "localhost";

const ALLOWED_STATUSES = ["on", "off"];

const server = createServer((req, res) => {
  const method = req.method;
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname.replace(/\/$/, "") || "/";

  res.setHeader("Content-Type", "application/json; charset=utf-8");

  // --- GET /devices — список пристроїв, фільтрація по кімнаті ---
  if (method === "GET" && pathname === "/devices") {
    const room = parsedUrl.searchParams.get("room");

    let results = [...DEVICES];
    if (room) {
      results = results.filter(
        (d) => d.room.toLowerCase() === room.toLowerCase()
      );
    }

    res.statusCode = 200;
    return res.end(JSON.stringify({ count: results.length, items: results }));
  }

  // --- GET /devices/:id — отримати один пристрій ---
  if (method === "GET" && pathname.match(/^\/devices\/\d+$/)) {
    const id = parseInt(pathname.split("/")[2]);
    const device = DEVICES.find((d) => d.id === id);

    if (!device) {
      res.statusCode = 404;
      return res.end(JSON.stringify({ error: "Device not found" }));
    }

    res.statusCode = 200;
    return res.end(JSON.stringify(device));
  }

  // --- POST /devices — додати новий пристрій ---
  if (method === "POST" && pathname === "/devices") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "Invalid JSON" }));
      }

      if (!data.device || typeof data.device !== "string" || !data.device.trim()) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "'device' is required and must be a non-empty string" }));
      }

      if (!data.room || typeof data.room !== "string" || !data.room.trim()) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "'room' is required and must be a non-empty string" }));
      }

      if (data.status !== undefined && !ALLOWED_STATUSES.includes(data.status)) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: `'status' must be one of: ${ALLOWED_STATUSES.join(", ")}` }));
      }

      const nextId = DEVICES.length > 0 ? DEVICES[DEVICES.length - 1].id + 1 : 1;

      const newDevice = {
        id: nextId,
        device: data.device.trim(),
        status: data.status || "off",
        room: data.room.trim(),
      };

      DEVICES.push(newDevice);
      res.statusCode = 201;
      res.end(JSON.stringify({ message: "Created", device: newDevice }));
    });
    return;
  }

  // --- PATCH /devices/:id — часткове оновлення пристрою ---
  if (method === "PATCH" && pathname.match(/^\/devices\/\d+$/)) {
    const id = parseInt(pathname.split("/")[2]);
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "Invalid JSON" }));
      }

      if (data.id !== undefined) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "Updating 'id' is not allowed" }));
      }

      if (Object.keys(data).length === 0) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "Request body must contain at least one field to update" }));
      }

      if (data.device !== undefined && (typeof data.device !== "string" || !data.device.trim())) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "'device' must be a non-empty string" }));
      }

      if (data.room !== undefined && (typeof data.room !== "string" || !data.room.trim())) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "'room' must be a non-empty string" }));
      }

      if (data.status !== undefined && !ALLOWED_STATUSES.includes(data.status)) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: `'status' must be one of: ${ALLOWED_STATUSES.join(", ")}` }));
      }

      const index = DEVICES.findIndex((d) => d.id === id);
      if (index === -1) {
        res.statusCode = 404;
        return res.end(JSON.stringify({ error: "Device not found" }));
      }

      DEVICES[index] = { ...DEVICES[index], ...data, id: DEVICES[index].id };
      res.statusCode = 200;
      res.end(JSON.stringify({ message: "Updated", device: DEVICES[index] }));
    });
    return;
  }

  // --- DELETE /devices/:id — видалити пристрій ---
  if (method === "DELETE" && pathname.match(/^\/devices\/\d+$/)) {
    const id = parseInt(pathname.split("/")[2]);
    const originalLength = DEVICES.length;

    DEVICES = DEVICES.filter((d) => d.id !== id);

    if (DEVICES.length < originalLength) {
      res.statusCode = 200;
      return res.end(JSON.stringify({ message: "Device removed from network" }));
    }

    res.statusCode = 404;
    return res.end(JSON.stringify({ error: "Device not found" }));
  }

  // 404
  res.statusCode = 404;
  res.end(JSON.stringify({ error: "Route not found" }));
});

server.listen(PORT, HOSTNAME, () => {
  console.log(`Server running at http://${HOSTNAME}:${PORT}/`);
});
