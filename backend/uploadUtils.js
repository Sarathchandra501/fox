// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - UPLOAD VALIDATION & STREAMING MULTIPART PARSERS
// ==============================================================================

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ALLOWED_VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.ogg', '.ogv', '.mov', '.m4v', '.mkv']);
const BLOCKED_NOTE_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.com', '.msi', '.scr', '.vbs', '.vbe', '.jse',
  '.wsf', '.wsh', '.ps1', '.psm1', '.psd1', '.dll', '.sys', '.reg', '.hta',
  '.jar', '.apk', '.dmg', '.pkg', '.deb', '.rpm', '.app', '.sh',
  '.php', '.phtml', '.jsp', '.asp', '.aspx', '.cgi', '.pl', '.py', '.rb',
  '.js', '.mjs', '.cjs', '.html', '.htm', '.xhtml', '.svg', '.swf',
  '.xlsm', '.docm', '.pptm', '.dotm', '.xltm', '.potm'
]);

const ALLOWED_NOTE_EXTENSIONS = new Set([
  '.pdf', '.doc', '.docx', '.dotx', '.odt', '.rtf', '.pages',
  '.ppt', '.pptx', '.pps', '.ppsx', '.potx', '.odp', '.key',
  '.xls', '.xlsx', '.ods', '.numbers', '.csv', '.tsv',
  '.txt', '.md', '.json', '.xml', '.yaml', '.yml', '.sql', '.epub', '.zip',
  '.png', '.jpg', '.jpeg', '.webp', '.gif'
]);

function inspectUploadedFileSafety(buffer, originalFileName, { excelOnly = false } = {}) {
  const base = path.basename(String(originalFileName || 'upload'));
  const ext = path.extname(base).toLowerCase();
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { safe: false, reason: 'Uploaded file is empty.' };
  }
  if (ext && BLOCKED_NOTE_EXTENSIONS.has(ext)) {
    return {
      safe: false,
      reason: 'Executable, macro-enabled, HTML/SVG, or script files are blocked for security.'
    };
  }
  if (excelOnly && !new Set(['.xlsx', '.xls', '.csv', '.tsv', '.xml']).has(ext)) {
    return {
      safe: false,
      reason: 'Unsupported spreadsheet format. Please upload .xlsx, .csv, .tsv, or XML .xls.'
    };
  }
  if (!excelOnly && (!ext || !ALLOWED_NOTE_EXTENSIONS.has(ext))) {
    return {
      safe: false,
      reason: 'File type is not in the allowed document/media allowlist (.pdf, .docx, .pptx, .xlsx, .csv, .txt, .md, .sql, .zip, .png, .jpg, .webp).'
    };
  }
  const isMz = buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a;
  const isElf = buffer.length >= 4 && buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46;
  const isMachO = buffer.length >= 4 && (
    (buffer[0] === 0xfe && buffer[1] === 0xed && buffer[2] === 0xfa && (buffer[3] === 0xce || buffer[3] === 0xcf)) ||
    (buffer[0] === 0xcf && buffer[1] === 0xfa && buffer[2] === 0xed && buffer[3] === 0xfe)
  );
  const headText = buffer.subarray(0, Math.min(buffer.length, 32768)).toString('utf8');
  if (isMz || isElf || isMachO || headText.startsWith('#!')) {
    return {
      safe: false,
      reason: 'Malicious or executable binary/script signature detected in uploaded file.'
    };
  }
  if ((excelOnly && ext === '.xlsx') || (ext === '.zip')) {
    const isPkZip = buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
    if (!isPkZip) {
      return {
        safe: false,
        reason: `Invalid ${ext} archive header.`
      };
    }
  }
  if (ext === '.png' && !(buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47)) {
    return { safe: false, reason: 'Invalid PNG file signature.' };
  }
  if ((ext === '.jpg' || ext === '.jpeg') && !(buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)) {
    return { safe: false, reason: 'Invalid JPEG file signature.' };
  }
  if (/<script[\s>]|<\?php|javascript:|onerror\s*=|onload\s*=/i.test(headText)) {
    return {
      safe: false,
      reason: 'Potentially harmful script payload detected inside uploaded file.'
    };
  }
  return { safe: true, ext };
}

function findBoundaryOffsetsInFile(fd, fileSize, boundaryBuf) {
  const offsets = [];
  const CHUNK_SIZE = 256 * 1024;
  const overlap = boundaryBuf.length + 4;
  const buf = Buffer.allocUnsafe(CHUNK_SIZE + overlap);
  let pos = 0;
  let carry = 0;
  while (pos < fileSize) {
    const toRead = Math.min(CHUNK_SIZE, fileSize - pos);
    const bytesRead = fs.readSync(fd, buf, carry, toRead, pos);
    if (bytesRead <= 0) break;
    const total = carry + bytesRead;
    const view = buf.subarray(0, total);
    let idx = 0;
    while (idx <= total - boundaryBuf.length) {
      const found = view.indexOf(boundaryBuf, idx);
      if (found === -1) break;
      const absOffset = pos - carry + found;
      if (offsets.length === 0 || offsets[offsets.length - 1] !== absOffset) {
        offsets.push(absOffset);
      }
      idx = found + boundaryBuf.length;
    }
    pos += bytesRead;
    if (pos < fileSize) {
      carry = Math.min(overlap, total);
      buf.copy(buf, 0, total - carry, total);
    }
  }
  return offsets;
}

function copyFileRange(srcPath, destPath, start, end) {
  return new Promise((resolve, reject) => {
    if (end <= start) {
      fs.writeFileSync(destPath, Buffer.alloc(0));
      return resolve(0);
    }
    const rs = fs.createReadStream(srcPath, { start, end: end - 1 });
    const ws = fs.createWriteStream(destPath);
    let written = 0;
    rs.on('data', (c) => { written += c.length; });
    rs.on('error', reject);
    ws.on('error', reject);
    ws.on('finish', () => resolve(written));
    rs.pipe(ws);
  });
}

async function parseMultipartVideoFileToDisk(tempFilePath, contentTypeHeader, destTempDir) {
  const match = String(contentTypeHeader || '').match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!match) return null;
  const boundaryBuf = Buffer.from(`--${match[1] || match[2]}`);
  const stat = fs.statSync(tempFilePath);
  const fd = fs.openSync(tempFilePath, 'r');
  const fields = {};
  let videoFileMeta = null;
  try {
    const offsets = findBoundaryOffsetsInFile(fd, stat.size, boundaryBuf);
    for (let i = 0; i < offsets.length - 1; i++) {
      let partStart = offsets[i] + boundaryBuf.length;
      const tailProbe = Buffer.allocUnsafe(2);
      if (partStart + 2 <= stat.size) {
        fs.readSync(fd, tailProbe, 0, 2, partStart);
        if (tailProbe[0] === 45 && tailProbe[1] === 45) break;
        if (tailProbe[0] === 13 && tailProbe[1] === 10) partStart += 2;
      }
      let partEnd = offsets[i + 1];
      if (partEnd >= partStart + 2) {
        const endProbe = Buffer.allocUnsafe(2);
        fs.readSync(fd, endProbe, 0, 2, partEnd - 2);
        if (endProbe[0] === 13 && endProbe[1] === 10) partEnd -= 2;
      }
      const hdrWindowLen = Math.min(8192, Math.max(0, partEnd - partStart));
      if (hdrWindowLen <= 0) continue;
      const hdrBuf = Buffer.allocUnsafe(hdrWindowLen);
      fs.readSync(fd, hdrBuf, 0, hdrWindowLen, partStart);
      const headerEnd = hdrBuf.indexOf('\r\n\r\n');
      if (headerEnd === -1) continue;
      const headerStr = hdrBuf.subarray(0, headerEnd).toString('utf8');
      const bodyStart = partStart + headerEnd + 4;
      const nameMatch = headerStr.match(/name="([^"]+)"/i);
      const fileMatch = headerStr.match(/filename="([^"]*)"/i);
      const typeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);
      if (!nameMatch) continue;
      const fieldName = nameMatch[1];
      if (fileMatch) {
        const origName = path.basename(fileMatch[1] || 'lecture.mp4');
        const ext = (path.extname(origName) || '.mp4').toLowerCase();
        const stagedPath = path.join(destTempDir, `.staged-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
        const byteCount = await copyFileRange(tempFilePath, stagedPath, bodyStart, partEnd);
        videoFileMeta = {
          fieldName,
          filename: origName,
          contentType: (typeMatch ? typeMatch[1] : 'application/octet-stream').trim().toLowerCase(),
          stagedPath,
          sizeBytes: byteCount
        };
      } else {
        const valLen = Math.min(65536, Math.max(0, partEnd - bodyStart));
        const valBuf = Buffer.allocUnsafe(valLen);
        if (valLen > 0) fs.readSync(fd, valBuf, 0, valLen, bodyStart);
        fields[fieldName] = valBuf.toString('utf8');
      }
    }
  } finally {
    fs.closeSync(fd);
  }
  return { fields, videoFileMeta };
}

function parseMultipartFormData(rawBuffer, contentTypeHeader) {
  const match = String(contentTypeHeader || '').match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!match) return null;
  const boundary = match[1] || match[2];
  const boundaryBuf = Buffer.from(`--${boundary}`);
  const fields = {};
  const files = {};

  let start = rawBuffer.indexOf(boundaryBuf);
  while (start !== -1) {
    start += boundaryBuf.length;
    if (rawBuffer[start] === 45 && rawBuffer[start + 1] === 45) break;
    if (rawBuffer[start] === 13 && rawBuffer[start + 1] === 10) start += 2;

    const nextBoundary = rawBuffer.indexOf(boundaryBuf, start);
    if (nextBoundary === -1) break;

    let partBuf = rawBuffer.subarray(start, nextBoundary);
    if (partBuf.length >= 2 && partBuf[partBuf.length - 2] === 13 && partBuf[partBuf.length - 1] === 10) {
      partBuf = partBuf.subarray(0, partBuf.length - 2);
    }

    const headerEnd = partBuf.indexOf('\r\n\r\n');
    if (headerEnd !== -1) {
      const headerStr = partBuf.subarray(0, headerEnd).toString('utf8');
      const bodySlice = partBuf.subarray(headerEnd + 4);
      const nameMatch = headerStr.match(/name="([^"]+)"/i);
      const fileMatch = headerStr.match(/filename="([^"]*)"/i);
      const typeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);
      if (nameMatch) {
        const fieldName = nameMatch[1];
        if (fileMatch) {
          files[fieldName] = {
            filename: path.basename(fileMatch[1] || 'lecture.mp4'),
            contentType: (typeMatch ? typeMatch[1] : 'application/octet-stream').trim().toLowerCase(),
            buffer: bodySlice
          };
        } else {
          fields[fieldName] = bodySlice.toString('utf8');
        }
      }
    }
    start = nextBoundary;
  }
  return { fields, files };
}

module.exports = {
  ALLOWED_VIDEO_EXTENSIONS,
  BLOCKED_NOTE_EXTENSIONS,
  ALLOWED_NOTE_EXTENSIONS,
  inspectUploadedFileSafety,
  parseMultipartVideoFileToDisk,
  parseMultipartFormData
};
