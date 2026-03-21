'use strict';

const controller = require('#controllers/device.controller');

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function extractIdParam(pathname) {
  const match = pathname.match(/^\/devices\/(\d+)$/);
  return match ? { id: match[1] } : null;
}

async function deviceRoutes(req, res, method, pathname) {
  if (method === 'GET' && pathname === '/devices') {
    const url = new URL(req.url, `http://${req.headers.host}`);
    req.url = url;
    return controller.getDevices(req, res);
  }

  const idParams = extractIdParam(pathname);

  if (method === 'GET' && idParams) {
    req.params = idParams;
    return controller.getDeviceById(req, res);
  }

  if (method === 'POST' && pathname === '/devices') {
    try {
      req.body = await parseBody(req);
    } catch {
      return res.send(400, { error: 'Invalid JSON' });
    }
    return controller.createDevice(req, res);
  }

  if (method === 'PATCH' && idParams) {
    req.params = idParams;
    try {
      req.body = await parseBody(req);
    } catch {
      return res.send(400, { error: 'Invalid JSON' });
    }
    return controller.updateDevice(req, res);
  }

  if (method === 'DELETE' && idParams) {
    req.params = idParams;
    return controller.deleteDevice(req, res);
  }

  return null;
}

module.exports = { deviceRoutes };
