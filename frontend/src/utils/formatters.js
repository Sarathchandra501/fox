/**
 * Replaces underscores with hyphens in user-facing codes, status badges, role tags,
 * permission identifiers, and category labels while keeping display text legible.
 */
export function hyphenateCode(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/_/g, '-');
}

export const STANDARD_EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function sanitizeTenDigitPhone(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 10);
}

export function isValidTenDigitPhone(value) {
  return /^\d{10}$/.test(String(value || '').trim());
}

export function isValidStandardEmail(value) {
  return STANDARD_EMAIL_REGEX.test(String(value || '').trim());
}

const BLOCKED_UPLOAD_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.com', '.msi', '.scr', '.vbs', '.vbe', '.jse',
  '.wsf', '.wsh', '.ps1', '.psm1', '.psd1', '.dll', '.sys', '.reg', '.hta',
  '.jar', '.apk', '.dmg', '.pkg', '.deb', '.rpm', '.app', '.sh',
  '.php', '.phtml', '.jsp', '.asp', '.aspx', '.cgi', '.pl', '.py', '.rb',
  '.js', '.mjs', '.cjs', '.html', '.htm', '.xhtml', '.svg', '.swf',
  '.xlsm', '.docm', '.pptm', '.dotm', '.xltm', '.potm'
]);

const ALLOWED_DOCUMENT_EXTENSIONS = new Set([
  '.pdf', '.doc', '.docx', '.dotx', '.odt', '.rtf', '.pages',
  '.ppt', '.pptx', '.pps', '.ppsx', '.potx', '.odp', '.key',
  '.xls', '.xlsx', '.ods', '.numbers', '.csv', '.tsv',
  '.txt', '.md', '.json', '.xml', '.yaml', '.yml', '.sql', '.epub', '.zip',
  '.png', '.jpg', '.jpeg', '.webp', '.gif'
]);

export function formatDateIN(value) {
  if (!value) return '—';
  const raw = String(value);
  const parsed = new Date(raw.length === 10 ? `${raw}T00:00:00+05:30` : raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatDateTimeIST(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  const formatted = parsed.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  return `${formatted} IST`;
}

export function validateSafeDocumentFile(file, { excelOnly = false } = {}) {
  if (!file) return { valid: false, error: 'No file selected.' };
  const name = String(file.name || '').trim();
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? name.slice(dotIdx).toLowerCase() : '';
  if (file.size === 0) {
    return { valid: false, error: 'Selected file is empty (0 bytes).' };
  }
  if (ext && BLOCKED_UPLOAD_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: 'Executable, macro-enabled, HTML/SVG, or script files are blocked for security.'
    };
  }
  if (excelOnly && !new Set(['.xlsx', '.xls', '.csv', '.tsv', '.xml']).has(ext)) {
    return {
      valid: false,
      error: 'Unsupported spreadsheet format. Only .xlsx, .csv, .tsv, or XML .xls files are permitted.'
    };
  }
  if (!excelOnly && (!ext || !ALLOWED_DOCUMENT_EXTENSIONS.has(ext))) {
    return {
      valid: false,
      error: 'Unsupported file type. Allowed: PDF, Word, PowerPoint, Excel, CSV, TXT, MD, SQL, ZIP, or PNG/JPG/WEBP images.'
    };
  }
  return { valid: true, ext };
}
