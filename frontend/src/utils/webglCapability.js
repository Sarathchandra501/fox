// Cached detection of CPU-emulated (software) WebGL renderers.
// Real GPU devices always return false and receive the full 3D WebGL experience.
let cachedIsSoftware = null;

const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|softpipe|microsoft basic render driver|\bsoftware\b/i;

export function isSoftwareWebGL() {
  if (cachedIsSoftware !== null) return cachedIsSoftware;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    cachedIsSoftware = false;
    return cachedIsSoftware;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');

    if (!gl) {
      cachedIsSoftware = true;
      return cachedIsSoftware;
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');

    cachedIsSoftware = SOFTWARE_RENDERER_RE.test(renderer);

    const loseExt = gl.getExtension('WEBGL_lose_context');
    if (loseExt) loseExt.loseContext();
  } catch {
    cachedIsSoftware = false;
  }

  return cachedIsSoftware;
}
