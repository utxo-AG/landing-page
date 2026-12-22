/*
  Lite mode for desktops without hardware acceleration: when WebGL is missing or runs on the CPU
  (SwiftShader, llvmpipe ...), .is-lite on <html> switches off what is expensive to paint (rules in styles/base.css).
  Phones get .is-lite earlier from the inline script in layouts/Base.astro. The probe context is released at once.
*/
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i;

export function lite() {
  const root = document.documentElement;
  if (root.classList.contains('is-lite')) return;
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  let slow = !gl;
  if (gl) {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    slow = SOFTWARE.test(`${gl.getParameter(gl.RENDERER)} ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''}`);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  if (slow) root.classList.add('is-lite');
}
