// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - PRODUCTION STORAGE & DISK-SPACE GUARD
// ==============================================================================

const fs = require('fs');
const path = require('path');

const DEFAULT_MIN_FREE_DISK_BYTES = 512 * 1024 * 1024; // 512 MB safety headroom for SQLite WAL & uploads

function getMinFreeDiskBytes() {
  const raw = process.env.DIGIFOX_MIN_FREE_DISK_BYTES;
  if (raw !== undefined && raw !== '') {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return DEFAULT_MIN_FREE_DISK_BYTES;
}

function checkDiskSpace(targetDir, minFreeBytes = getMinFreeDiskBytes()) {
  try {
    fs.mkdirSync(targetDir, { recursive: true });
    if (typeof fs.statfsSync !== 'function') {
      return { ok: true, supported: false, freeBytes: null, totalBytes: null, minFreeBytes };
    }
    const stat = fs.statfsSync(targetDir);
    const freeBytes = Number(stat.bavail) * Number(stat.bsize);
    const totalBytes = Number(stat.blocks) * Number(stat.bsize);
    return {
      ok: freeBytes >= minFreeBytes,
      supported: true,
      freeBytes,
      totalBytes,
      minFreeBytes
    };
  } catch (err) {
    return { ok: true, supported: false, freeBytes: null, totalBytes: null, minFreeBytes, error: err.message };
  }
}

function cleanupStaleTempFiles(dirs = [], maxAgeMs = 60 * 60 * 1000) {
  const now = Date.now();
  let removed = 0;
  for (const dir of dirs) {
    if (!dir || !fs.existsSync(dir)) continue;
    try {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isFile()) continue;
        if (!entry.name.startsWith('.tmp-') && !entry.name.startsWith('.staged-')) continue;
        const fullPath = path.join(dir, entry.name);
        try {
          const st = fs.statSync(fullPath);
          if (now - st.mtimeMs >= maxAgeMs) {
            fs.unlinkSync(fullPath);
            removed += 1;
          }
        } catch {
          // Ignore races with active uploads
        }
      }
    } catch {
      // Ignore unreadable directory
    }
  }
  return removed;
}

function scanDirUsage(dir, referencedSet) {
  let totalBytes = 0;
  let fileCount = 0;
  const orphanedFiles = [];
  if (!dir || !fs.existsSync(dir)) {
    return { totalBytes, fileCount, orphanedFiles };
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const fullPath = path.join(dir, entry.name);
    try {
      const st = fs.statSync(fullPath);
      totalBytes += st.size;
      fileCount += 1;
      if (!entry.name.startsWith('.tmp-') && !entry.name.startsWith('.staged-') && referencedSet && !referencedSet.has(entry.name)) {
        orphanedFiles.push({ fileName: entry.name, sizeBytes: st.size });
      }
    } catch {
      // Ignore transient file errors
    }
  }
  return { totalBytes, fileCount, orphanedFiles };
}

function inspectStorageHealth({
  dbPath,
  videoDir,
  noteDir,
  referencedVideoFiles = new Set(),
  referencedNoteFiles = new Set()
}) {
  const disk = checkDiskSpace(path.dirname(dbPath));
  let dbBytes = 0;
  for (const suffix of ['', '-wal', '-shm']) {
    const p = `${dbPath}${suffix}`;
    if (fs.existsSync(p)) {
      try {
        dbBytes += fs.statSync(p).size;
      } catch {}
    }
  }
  const videos = scanDirUsage(videoDir, referencedVideoFiles);
  const notes = scanDirUsage(noteDir, referencedNoteFiles);
  return {
    disk,
    dbBytes,
    videos,
    notes,
    totalUploadBytes: videos.totalBytes + notes.totalBytes
  };
}

module.exports = {
  DEFAULT_MIN_FREE_DISK_BYTES,
  getMinFreeDiskBytes,
  checkDiskSpace,
  cleanupStaleTempFiles,
  inspectStorageHealth
};
