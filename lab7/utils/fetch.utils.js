import fs from 'fs/promises';
import path from 'path';

export async function fetchWithRetry(url, { retries = 3, timeout = 5000, headers = {} } = {}) {
  let lastError;
  for (let attempt = 0; attempt < retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { signal: controller.signal, headers });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt === retries - 1) break;
      const delay = 1000 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

export async function readCache(filePath, ttlMs) {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    const cached = JSON.parse(content);
    if (Date.now() - cached.savedAt < ttlMs) return cached.data;
    return null;
  } catch {
    return null;
  }
}

export async function writeCache(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify({ savedAt: Date.now(), data }, null, 2));
}
