// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - STRUCTURED JSON LOGGER WITH SECRET REDACTION
// ==============================================================================

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const configuredLevel = String(process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'info'))
  .trim()
  .toLowerCase();
const ACTIVE_LEVEL = Object.prototype.hasOwnProperty.call(LEVELS, configuredLevel)
  ? LEVELS[configuredLevel]
  : LEVELS.info;

const SENSITIVE_KEY_RE = /(password|passphrase|secret|token|jwt|otp|cookie|authorization|smtp_pass|backup_key|private_key)/i;

function scrubString(val) {
  return String(val)
    .replace(/Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi, 'Bearer [REDACTED]')
    .replace(/(digifox_session|digifox_td(?:_\d+)?|digifox_csrf)=([^;\s]+)/gi, '$1=[REDACTED]');
}

function redactValue(value, depth = 0) {
  if (value === null || value === undefined) return value;
  if (depth > 4) return '[TRUNCATED]';
  if (typeof value === 'string') return scrubString(value);
  if (typeof value !== 'object') return value;
  if (value instanceof Error) {
    return {
      name: value.name,
      message: scrubString(value.message || '')
    };
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactValue(item, depth + 1));
  }
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = redactValue(v, depth + 1);
    }
  }
  return out;
}

function emit(level, event, meta = {}) {
  if (LEVELS[level] > ACTIVE_LEVEL) return;
  const entry = {
    ts: new Date().toISOString(),
    level: level.toUpperCase(),
    event: String(event || 'log'),
    ...(meta && typeof meta === 'object' ? redactValue(meta) : { detail: scrubString(meta) })
  };
  const line = JSON.stringify(entry);
  if (level === 'error') {
    process.stderr.write(`${line}\n`);
  } else {
    process.stdout.write(`${line}\n`);
  }
}

module.exports = {
  error: (event, meta) => emit('error', event, meta),
  warn: (event, meta) => emit('warn', event, meta),
  info: (event, meta) => emit('info', event, meta),
  debug: (event, meta) => emit('debug', event, meta),
  redactValue
};
