'use strict';

const config = require('#config');

function log(method, path, status) {
  const level = status >= 500 ? 'ERROR' : status >= 400 ? 'WARN' : 'INFO';

  if (!config.IS_DEVELOPMENT && status < 400) return;

  const line = `${new Date().toISOString()} | ${level} | ${method} | ${path} | ${status}`;
  const stream = status >= 400 ? process.stderr : process.stdout;
  stream.write(line + '\n');
}

module.exports = { log };
