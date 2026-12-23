const zlib = require('zlib');

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'Express',
  'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring Boot', 'C++', 'C#', '.NET', 'Go',
  'Rust', 'PHP', 'Laravel', 'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'SQLite',
  'HTML', 'CSS', 'Tailwind CSS', 'Bootstrap', 'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes',
  'Git', 'GitHub', 'CI/CD', 'Linux', 'REST API', 'GraphQL', 'Machine Learning', 'Deep Learning',
  'AI', 'NLP', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Data Analysis', 'Power BI',
  'Tableau', 'Excel', 'Figma', 'UI/UX', 'SEO', 'Digital Marketing', 'Android', 'Flutter',
  'React Native', 'Kotlin', 'Swift', 'Cybersecurity', 'DevOps', 'Terraform', 'Testing', 'QA',
  'Selenium', 'Playwright', 'Cypress'
];

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

function extractTextFromDocx(buffer) {
  // Minimal ZIP local file header scanner to extract word/document.xml
  const chunks = [];
  let offset = 0;
  const maxEntries = 200;
  let entries = 0;
  while (offset + 30 <= buffer.length && entries < maxEntries) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
    const method = buffer.readUInt16LE(offset + 8);
    const compSize = buffer.readUInt32LE(offset + 18);
    const nameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    if (nameStart + nameLen > buffer.length || dataStart > buffer.length) break;
    const fileName = buffer.slice(nameStart, nameStart + nameLen).toString('utf8');
    // If compSize is 0 (data descriptor flag), stop scanning that entry safely
    const dataEnd = compSize > 0 ? Math.min(dataStart + compSize, buffer.length) : dataStart;
    if (
      compSize > 0 &&
      /^word\/(document|header\d+|footer\d+)\.xml$/i.test(fileName)
    ) {
      const slice = buffer.slice(dataStart, dataEnd);
      try {
        const xml = method === 8 ? zlib.inflateRawSync(slice).toString('utf8') : slice.toString('utf8');
        const cleaned = decodeXmlEntities(
          xml
            .replace(/<\/w:p>/g, '\n')
            .replace(/<w:tab\/>/g, ' ')
            .replace(/<w:br\/>/g, '\n')
            .replace(/<[^>]+>/g, ' ')
        );
        chunks.push(cleaned);
      } catch {
        // Ignore corrupt/unsupported entry
      }
    }
    if (compSize === 0) break;
    offset = dataEnd;
    entries += 1;
  }
  return chunks.join('\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

function unescapePdfString(s) {
  return String(s || '')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

function extractPdfTextTokens(raw) {
  const parts = [];
  // Match literal strings inside (...) near TJ/Tj operators
  const parenRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*(?:Tj|'|")/g;
  let m;
  while ((m = parenRegex.exec(raw)) !== null) {
    const t = unescapePdfString(m[1]).trim();
    if (t && /[a-zA-Z0-9@]/.test(t)) parts.push(t);
  }
  // Match TJ arrays [(abc) -10 (def)] TJ
  const tjArrayRegex = /\[((?:[^\]\\]|\\.)*)\]\s*TJ/g;
  while ((m = tjArrayRegex.exec(raw)) !== null) {
    const arrStr = m[1];
    const innerRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
    let inner;
    const joined = [];
    while ((inner = innerRegex.exec(arrStr)) !== null) {
      joined.push(unescapePdfString(inner[1]));
    }
    const line = joined.join('').trim();
    if (line && /[a-zA-Z0-9@]/.test(line)) parts.push(line);
  }
  return parts.join('\n');
}

function extractTextFromPdf(buffer) {
  const collected = [];
  const rawLatin = buffer.toString('latin1');
  const direct = extractPdfTextTokens(rawLatin);
  if (direct) collected.push(direct);

  // Also decompress FlateDecode streams safely (bounded count & size)
  const streamRegex = /stream\r?\n/g;
  let match;
  let count = 0;
  while ((match = streamRegex.exec(rawLatin)) !== null && count < 40) {
    const start = match.index + match[0].length;
    const end = rawLatin.indexOf('endstream', start);
    if (end === -1) break;
    const sliceLen = end - start;
    if (sliceLen > 0 && sliceLen < 512 * 1024) {
      const header = rawLatin.slice(Math.max(0, match.index - 200), match.index);
      if (/\/FlateDecode/i.test(header)) {
        let slice = buffer.slice(start, end);
        // Trim trailing CRLF before endstream
        while (slice.length > 0 && (slice[slice.length - 1] === 0x0a || slice[slice.length - 1] === 0x0d)) {
          slice = slice.slice(0, slice.length - 1);
        }
        try {
          const inflated = zlib.inflateSync(slice, { maxOutputLength: 1024 * 1024 }).toString('latin1');
          const extracted = extractPdfTextTokens(inflated);
          if (extracted) collected.push(extracted);
        } catch {
          // Ignore non-zlib or malformed streams
        }
      }
    }
    count += 1;
    streamRegex.lastIndex = end + 9;
  }

  return collected.join('\n').replace(/[^\x09\x0a\x0d\x20-\x7e]/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
}

function extractResumeText(buffer, ext) {
  const lower = String(ext || '').toLowerCase();
  if (lower === '.txt' || lower === '.md') {
    return buffer.toString('utf8').replace(/\r\n/g, '\n').trim();
  }
  if (lower === '.docx') {
    return extractTextFromDocx(buffer);
  }
  if (lower === '.pdf') {
    return extractTextFromPdf(buffer);
  }
  return '';
}

function parseResumeFields(rawText) {
  const text = String(rawText || '').slice(0, 30000);
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const result = {};

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) result.email = emailMatch[0].toLowerCase();

  const phoneMatch = text.match(/(?:\+91[\s.-]?|0)?([6-9]\d{4}[\s.-]?\d{5})/) || text.match(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  if (phoneMatch) {
    const cleaned = phoneMatch[0].replace(/[^\d+]/g, '');
    if (cleaned.replace(/\D/g, '').length >= 10) result.phone = cleaned;
  }

  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+\/?/i);
  if (linkedinMatch) {
    result.linkedinUrl = /^https?:\/\//i.test(linkedinMatch[0]) ? linkedinMatch[0] : `https://${linkedinMatch[0]}`;
  }

  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+\/?/i);
  if (githubMatch) {
    result.githubUrl = /^https?:\/\//i.test(githubMatch[0]) ? githubMatch[0] : `https://${githubMatch[0]}`;
  }

  // Name heuristic: first clean line without email, phone, URL, or section header keywords
  const skipNameRe = /resume|curriculum|vitae|profile|summary|contact|email|phone|mobile|address|linkedin|github|objective|education|experience|skills|projects|declaration/i;
  for (const line of lines.slice(0, 6)) {
    if (
      line.length >= 3 &&
      line.length <= 50 &&
      !line.includes('@') &&
      !/\d{3,}/.test(line) &&
      !skipNameRe.test(line) &&
      /^[A-Za-z][A-Za-z .'-]+$/.test(line)
    ) {
      result.name = line;
      break;
    }
  }

  // College / University heuristic
  const collegeLine = lines.find((l) =>
    /(?:university|college|institute of technology|engineering college|school of|academy)/i.test(l) && l.length <= 120
  );
  if (collegeLine) result.collegeOrOrg = collegeLine;

  // Degree / Branch heuristic
  const degreeMatch = text.match(/\b(B\.?\s?Tech|M\.?\s?Tech|B\.?\s?E\.?|M\.?\s?E\.?|BCA|MCA|B\.?\s?Sc|M\.?\s?Sc|MBA|BBA|Diploma)(?:\s*(?:in|[-–,])?\s*([A-Za-z &/]{2,35}))?/i);
  if (degreeMatch) {
    const rawDeg = degreeMatch[0].replace(/\s+/g, ' ').trim();
    result.degreeBranch = rawDeg.slice(0, 80);
  }

  // Graduation year heuristic (2018-2032)
  const gradMatch = text.match(/\b(20(?:1[89]|2[0-9]|3[0-2]))\b/);
  if (gradMatch) result.graduationYear = gradMatch[1];

  // CGPA / Percentage heuristic
  const cgpaMatch = text.match(/(?:cgpa|gpa)\s*[:\-]?\s*([0-9](?:\.\d{1,2})?)/i);
  if (cgpaMatch) {
    result.cgpa = `${cgpaMatch[1]} CGPA`;
  } else {
    const pctMatch = text.match(/(\d{2}(?:\.\d{1,2})?)\s*%/);
    if (pctMatch) result.cgpa = `${pctMatch[1]}%`;
  }

  // Experience years heuristic
  const expMatch = text.match(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i);
  if (expMatch) result.experienceYears = expMatch[1];

  // Skills extraction
  const foundSkills = [];
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = skill.length <= 2 ? new RegExp(`\\b${escaped}\\b`) : new RegExp(`(?:^|[^a-zA-Z0-9])${escaped}(?:$|[^a-zA-Z0-9])`, 'i');
    if (re.test(text)) foundSkills.push(skill);
  }
  if (foundSkills.length > 0) result.skills = foundSkills.slice(0, 18).join(', ');

  return result;
}

module.exports = {
  extractResumeText,
  parseResumeFields
};
