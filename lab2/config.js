const ALLOWED_NODE_ENV = ["development", "production"];

const errors = [];

const PORT = parseInt(process.env.PORT);
const HOSTNAME = process.env.HOSTNAME;
const NODE_ENV = process.env.NODE_ENV;

if (!process.env.PORT || isNaN(PORT) || PORT < 1 || PORT > 65535) {
  errors.push("PORT must be a valid number between 1 and 65535");
}

if (!HOSTNAME || typeof HOSTNAME !== "string" || !HOSTNAME.trim()) {
  errors.push("HOSTNAME is required and must be a non-empty string");
}

if (!NODE_ENV || !ALLOWED_NODE_ENV.includes(NODE_ENV)) {
  errors.push(`NODE_ENV must be one of: ${ALLOWED_NODE_ENV.join(", ")}`);
}

if (errors.length > 0) {
  errors.forEach((err) => process.stderr.write(`[CONFIG ERROR] ${err}\n`));
  process.exit(1);
}

module.exports = {
  PORT,
  HOSTNAME: HOSTNAME.trim(),
  NODE_ENV,
  IS_DEVELOPMENT: NODE_ENV === "development",
};
