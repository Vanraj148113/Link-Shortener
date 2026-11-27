const crypto = require('crypto');

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const RESERVED = new Set(['api', 'health', 'favicon.ico']);

function generateCode(length = 7) {
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return out;
}

function isValidUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidAlias(alias) {
  return /^[A-Za-z0-9_-]{3,30}$/.test(alias) && !RESERVED.has(alias.toLowerCase());
}

function detectDevice(ua = '') {
  if (/bot|crawl|spider|slurp/i.test(ua)) return 'bot';
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  if (/mobi|android|iphone/i.test(ua)) return 'mobile';
  return 'desktop';
}

function referrerHost(ref) {
  if (!ref) return 'direct';
  try {
    return new URL(ref).hostname;
  } catch {
    return 'direct';
  }
}

module.exports = { generateCode, isValidUrl, isValidAlias, detectDevice, referrerHost };
