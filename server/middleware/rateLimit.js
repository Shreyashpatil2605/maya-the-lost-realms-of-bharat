const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const hits = new Map();

function rateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = hits.get(ip);

  if (!entry || now - entry.windowStart > WINDOW_MS) {
    hits.set(ip, { count: 1, windowStart: now });
    return next();
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return res.status(429).json({
      error: 'Too many requests. Please pause a moment before speaking again.',
    });
  }

  entry.count += 1;
  return next();
}

function validateDialogueBody(req, res, next) {
  const { npcId, message } = req.body || {};

  if (typeof npcId !== 'string' || !/^[a-z0-9_]{2,40}$/.test(npcId)) {
    return res.status(400).json({ error: 'Invalid npcId.' });
  }

  if (typeof message !== 'string') {
    return res.status(400).json({ error: 'Message must be a string.' });
  }

  const cleaned = message.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (cleaned.length < 1 || cleaned.length > 400) {
    return res.status(400).json({
      error: 'Message must be between 1 and 400 characters.',
    });
  }

  req.body.message = cleaned;
  return next();
}

module.exports = {
  rateLimit,
  validateDialogueBody,
};
