'use strict';

const { createServer } = require('node:http');
const config = require('#config');
const { log } = require('#utils/logger');
const { createShutdownHandler } = require('#utils/shutdown');
const { deviceRoutes } = require('#routes/device.routes');

const START_TIME = Date.now();

const server = createServer(async (req, res) => {
  const method = req.method;
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname.replace(/\/$/, '') || '/';

  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  res.send = (status, body) => {
    res.statusCode = status;
    res.end(JSON.stringify(body));
    log(method, pathname, status);
  };

  if (method === 'GET' && pathname === '/health') {
    return res.send(200, {
      pid: process.pid,
      nodeVersion: process.version,
      platform: process.platform,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      startTime: START_TIME,
    });
  }

  const handled = await deviceRoutes(req, res, method, pathname);

  if (handled === null) {
    res.send(404, { error: 'Route not found' });
  }
});

createShutdownHandler(server);

server.listen(config.PORT, config.HOSTNAME, () => {
  process.stdout.write(
    `Server running at http://${config.HOSTNAME}:${config.PORT}/ [${config.NODE_ENV}]\n`
  );
});
