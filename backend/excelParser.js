const zlib = require('zlib');
const path = require('path');

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Extracts files from a PKZIP buffer (used to parse OOXML .xlsx packages with
 * built-in Node zlib only, supporting both Store=0 and Deflate=8 entries).
 */
function unzipEntries(zipBuffer) {
  const entries = new Map();
  // Locate End of Central Directory (PK\x05\x06) scanning from end
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuffer.length - 65558);
  for (let i = zipBuffer.length - 22; i >= minOffset; i--) {
    if (
      zipBuffer[i] === 0x50 &&
      zipBuffer[i + 1] === 0x4b &&
      zipBuffer[i + 2] === 0x05 &&
      zipBuffer[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid .xlsx archive (ZIP directory header not found).');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  if (totalEntries > 100) {
    throw new Error('Spreadsheet archive exceeds maximum allowed internal entry count.');
  }
  let cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  let totalUncompressedBytes = 0;
  const MAX_ENTRY_BYTES = 10 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 25 * 1024 * 1024;

  const startTimeMs = Date.now();
  const MAX_EXPANSION_RATIO = 100;
  for (let n = 0; n < totalEntries && cdOffset + 46 <= zipBuffer.length; n++) {
    if (Date.now() - startTimeMs > 5000) {
      throw new Error('Spreadsheet decompression exceeded processing time limit.');
    }
    if (zipBuffer.readUInt32LE(cdOffset) !== 0x02014b50) break;
    const method = zipBuffer.readUInt16LE(cdOffset + 10);
    const compSize = zipBuffer.readUInt32LE(cdOffset + 20);
    const nameLen = zipBuffer.readUInt16LE(cdOffset + 28);
    const extraLen = zipBuffer.readUInt16LE(cdOffset + 30);
    const commentLen = zipBuffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cdOffset + 42);
    const fileName = zipBuffer.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString('utf8');
    cdOffset += 46 + nameLen + extraLen + commentLen;

    if (localHeaderOffset + 30 > zipBuffer.length) continue;
    const lNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const lExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize > zipBuffer.length) {
      throw new Error('Corrupted spreadsheet archive entry length.');
    }
    const compressed = zipBuffer.subarray(dataStart, dataStart + compSize);

    let outBuf = null;
    if (method === 0) {
      outBuf = compressed;
    } else if (method === 8) {
      if (compSize === 0) {
        throw new Error('Invalid compressed spreadsheet entry.');
      }
      outBuf = zlib.inflateRawSync(compressed, { maxOutputLength: MAX_ENTRY_BYTES });
      if (outBuf.length / compSize > MAX_EXPANSION_RATIO && outBuf.length > 1024 * 1024) {
        throw new Error('Suspicious compression expansion ratio detected in spreadsheet.');
      }
    }
    if (outBuf) {
      totalUncompressedBytes += outBuf.length;
      if (totalUncompressedBytes > MAX_TOTAL_BYTES) {
        throw new Error('Spreadsheet archive exceeds maximum allowed uncompressed size.');
      }
      if (fileName.toLowerCase().endsWith('.xml')) {
        const xmlHead = outBuf.subarray(0, Math.min(outBuf.length, 4096)).toString('utf8');
        if (/<!DOCTYPE|<!ENTITY/i.test(xmlHead)) {
          throw new Error('Unsafe XML DTD/ENTITY declaration rejected in spreadsheet.');
        }
      }
      entries.set(fileName, outBuf);
    }
  }
  if (!entries.has('[Content_Types].xml') && !entries.has('xl/workbook.xml')) {
    throw new Error('Invalid .xlsx structure: missing required OOXML workbook metadata.');
  }
  return entries;
}

function colLettersToIndex(letters) {
  let idx = 0;
  const upper = String(letters || '').toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    idx = idx * 26 + (upper.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function colIndexToLetters(index) {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function parseSharedStringsXml(xml) {
  const strings = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = siRegex.exec(xml)) !== null) {
    const block = m[1];
    const tParts = [];
    const tRegex = /<t(?:\s+[^>]*)?>([\s\S]*?)<\/t>/g;
    let tm;
    while ((tm = tRegex.exec(block)) !== null) {
      tParts.push(decodeXmlEntities(tm[1]));
    }
    strings.push(tParts.join(''));
  }
  return strings;
}

function parseWorksheetRowsXml(xml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rm;
  while ((rm = rowRegex.exec(xml)) !== null) {
    const rowBlock = rm[1];
    const rowArr = [];
    const cellRegex = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    let fallbackCol = 0;
    while ((cm = cellRegex.exec(rowBlock)) !== null) {
      const attrs = cm[1] || '';
      const inner = cm[2] || '';
      const refMatch = attrs.match(/\br="([A-Z]+)\d+"/i);
      const typeMatch = attrs.match(/\bt="([^"]+)"/i);
      const colIdx = refMatch ? colLettersToIndex(refMatch[1]) : fallbackCol;
      fallbackCol = colIdx + 1;
      const cellType = typeMatch ? typeMatch[1] : '';

      let val = '';
      if (cellType === 'inlineStr') {
        const isParts = [];
        const tRegex = /<t(?:\s+[^>]*)?>([\s\S]*?)<\/t>/g;
        let tm;
        while ((tm = tRegex.exec(inner)) !== null) {
          isParts.push(decodeXmlEntities(tm[1]));
        }
        val = isParts.join('');
      } else {
        const vMatch = inner.match(/<v(?:\s+[^>]*)?>([\s\S]*?)<\/v>/);
        const rawV = vMatch ? decodeXmlEntities(vMatch[1]) : '';
        if (cellType === 's') {
          const sIdx = parseInt(rawV, 10);
          val = Number.isInteger(sIdx) && sharedStrings[sIdx] !== undefined ? sharedStrings[sIdx] : '';
        } else if (cellType === 'b') {
          val = rawV === '1' ? 'TRUE' : 'FALSE';
        } else {
          val = rawV;
        }
      }
      rowArr[colIdx] = String(val ?? '').trim();
    }
    if (rowArr.some((cell) => cell !== undefined && cell !== '')) {
      rows.push(Array.from(rowArr, (c) => (c === undefined ? '' : c)));
    }
  }
  return rows;
}

function parseXlsxBuffer(buffer) {
  const entries = unzipEntries(buffer);
  const sharedBuf = entries.get('xl/sharedStrings.xml');
  const sharedStrings = sharedBuf ? parseSharedStringsXml(sharedBuf.toString('utf8')) : [];

  // Prefer first sheet declared in workbook.xml -> workbook.xml.rels, fallback to sheet1.xml
  let sheetPath = 'xl/worksheets/sheet1.xml';
  const wbBuf = entries.get('xl/workbook.xml');
  const relsBuf = entries.get('xl/_rels/workbook.xml.rels');
  if (wbBuf && relsBuf) {
    const ridMatch = wbBuf.toString('utf8').match(/<sheet\b[^>]*r:id="([^"]+)"/i);
    if (ridMatch) {
      const relRegex = new RegExp(`<Relationship\\b[^>]*Id="${ridMatch[1]}"[^>]*Target="([^"]+)"`, 'i');
      const tMatch = relsBuf.toString('utf8').match(relRegex);
      if (tMatch) {
        const normalized = tMatch[1].replace(/^\/+/, '');
        sheetPath = normalized.startsWith('xl/') ? normalized : `xl/${normalized}`;
      }
    }
  }
  if (!entries.has(sheetPath)) {
    const firstSheetKey = Array.from(entries.keys()).find((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k));
    if (firstSheetKey) sheetPath = firstSheetKey;
  }
  const sheetBuf = entries.get(sheetPath);
  if (!sheetBuf) {
    throw new Error('No worksheet data found inside uploaded .xlsx spreadsheet.');
  }
  return parseWorksheetRowsXml(sheetBuf.toString('utf8'), sharedStrings);
}

function parseDelimitedText(text, delimiter = ',') {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

function parseXmlOrHtmlRows(text) {
  const rows = [];
  if (/<Row\b/i.test(text)) {
    const rowRegex = /<Row\b[^>]*>([\s\S]*?)<\/Row>/gi;
    let rm;
    while ((rm = rowRegex.exec(text)) !== null) {
      const cells = [];
      const dataRegex = /<Data\b[^>]*>([\s\S]*?)<\/Data>/gi;
      let dm;
      while ((dm = dataRegex.exec(rm[1])) !== null) {
        cells.push(decodeXmlEntities(dm[1]).trim());
      }
      if (cells.some(Boolean)) rows.push(cells);
    }
  } else if (/<tr\b/i.test(text)) {
    const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let rm;
    while ((rm = trRegex.exec(text)) !== null) {
      const cells = [];
      const tdRegex = /<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi;
      let dm;
      while ((dm = tdRegex.exec(rm[1])) !== null) {
        cells.push(decodeXmlEntities(dm[1].replace(/<[^>]+>/g, '')).trim());
      }
      if (cells.some(Boolean)) rows.push(cells);
    }
  }
  return rows;
}

function normalizeHeaderKey(rawHeader) {
  return String(rawHeader || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const HEADER_ALIAS_MAP = {
  name: 'name',
  fullname: 'name',
  studentname: 'name',
  candidatename: 'name',
  email: 'email',
  emailaddress: 'email',
  studentemail: 'email',
  officialemail: 'email',
  mail: 'email',
  phone: 'phone',
  phonenumber: 'phone',
  mobile: 'phone',
  mobilenumber: 'phone',
  contact: 'phone',
  contactnumber: 'phone',
  usn: 'enrollmentNumber',
  rollnumber: 'enrollmentNumber',
  rollno: 'enrollmentNumber',
  regno: 'enrollmentNumber',
  registrationnumber: 'enrollmentNumber',
  enrollmentnumber: 'enrollmentNumber',
  enrollmentno: 'enrollmentNumber',
  studentid: 'enrollmentNumber',
  college: 'college',
  collegename: 'college',
  institution: 'college',
  organizationorcollege: 'college',
  university: 'college',
  course: 'course',
  coursetitle: 'course',
  courseid: 'course',
  track: 'course',
  program: 'course',
  curriculumcode: 'course',
  academicyear: 'academicYear',
  year: 'academicYear',
  semester: 'academicYear',
  branch: 'department',
  department: 'department',
  technicalbackground: 'department',
  skills: 'department'
};

/**
 * Parses uploaded .xlsx, .csv, .tsv, or XML/HTML .xls into structured student records.
 */
function parseStudentSpreadsheet(buffer, filename = 'students.xlsx') {
  if (!buffer || buffer.length === 0) {
    throw new Error('Uploaded spreadsheet file is empty.');
  }
  const ext = path.extname(String(filename || '')).toLowerCase();
  let grid = [];

  if (buffer[0] === 0x50 && buffer[1] === 0x4b) {
    grid = parseXlsxBuffer(buffer);
  } else if (buffer.length >= 4 && buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0) {
    throw new Error('Legacy binary Excel (.xls) detected. Please Save As .xlsx or .csv in Excel and upload again.');
  } else {
    const text = buffer.toString('utf8');
    if (ext === '.xml' || /<Workbook\b/i.test(text) || /<table\b/i.test(text)) {
      grid = parseXmlOrHtmlRows(text);
    }
    if (grid.length === 0) {
      const firstLine = text.split(/\r?\n/)[0] || '';
      const delim = ext === '.tsv' || (firstLine.includes('\t') && !firstLine.includes(',')) ? '\t' : ',';
      grid = parseDelimitedText(text, delim);
    }
  }

  if (grid.length < 2) {
    throw new Error('Spreadsheet must contain a header row and at least one student row.');
  }

  const rawHeaders = grid[0];
  const mappedKeys = rawHeaders.map((h) => HEADER_ALIAS_MAP[normalizeHeaderKey(h)] || null);

  if (!mappedKeys.includes('name') || !mappedKeys.includes('email')) {
    throw new Error('Missing required columns: please include at least "Full Name" and "Email" columns.');
  }

  const records = [];
  for (let r = 1; r < grid.length; r++) {
    const row = grid[r];
    if (!row || row.every((c) => !String(c || '').trim())) continue;
    const item = { rowNumber: r + 1 };
    mappedKeys.forEach((key, cIdx) => {
      if (key && row[cIdx] !== undefined) {
        item[key] = String(row[cIdx]).trim();
      }
    });
    records.push(item);
  }
  return records;
}

// CRC-32 table for valid stored PKZIP output (.xlsx template download)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(fileEntries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, content } of fileEntries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const dataBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const sum = crc32(dataBuf);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(sum, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);
    localParts.push(local, dataBuf);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(sum, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);
    centralParts.push(central);

    offset += local.length + dataBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(fileEntries.length, 8);
  eocd.writeUInt16LE(fileEntries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

/**
 * Builds a valid downloadable .xlsx workbook template pre-filled with sample student columns.
 */
function buildSampleStudentsXlsxBuffer(collegeName = 'Andhra University', sampleCourse = 'Enterprise Full Stack Java & Cloud Development') {
  const rows = [
    ['Full Name', 'Email', 'USN / Roll Number', 'Phone', 'College', 'Course Track', 'Academic Year', 'Branch'],
    ['Aarav Sharma', 'aarav.student@college.edu', '21131A0501', '9876543210', collegeName, sampleCourse, '3rd Year', 'CSE'],
    ['Priya Nair', 'priya.student@college.edu', '21131A0502', '9876543211', collegeName, sampleCourse, '4th Year', 'IT']
  ];

  const rowsXml = rows
    .map((cells, rIdx) => {
      const cellsXml = cells
        .map((val, cIdx) => {
          const ref = `${colIndexToLetters(cIdx)}${rIdx + 1}`;
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cellsXml}</row>`;
    })
    .join('');

  const sheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetData>${rowsXml}</sheetData>` +
    `</worksheet>`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
    `</Types>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets><sheet name="Students" sheetId="1" r:id="rId1"/></sheets>` +
    `</workbook>`;

  const wbRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
    `</Relationships>`;

  return buildZipBuffer([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: wbRelsXml },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml }
  ]);
}

module.exports = {
  parseStudentSpreadsheet,
  buildSampleStudentsXlsxBuffer
};
