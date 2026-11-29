/** WebGL capability checks, kept separate from the 3D scene so they cost ~nothing to load. */

/** Renderer strings of CPU-only WebGL (SwiftShader, llvmpipe, Windows' Basic Render Driver…). */
export function isSoftwareRendererName(name: string) {
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

/**
 * True when WebGL runs on a real GPU. Without one (including Lighthouse / PageSpeed),
 * building and drawing the 3D hero blocks the main thread for seconds.
 */
export function hasHardwareWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !isSoftwareRendererName(name);
  } catch {
    return false;
  }
}
