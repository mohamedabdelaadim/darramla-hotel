/* Silk page: a photo hung as fabric, pulled by the cursor. Original code, no dependencies.
   fxSilk(img, { cols: 20, rows: 26, pull: 1, wind: 0.3, pin: "top" | "corners" })
   The image hangs as fabric and can be dragged; it springs back. Touch: swipe sideways (up/down still scrolls).
   No WebGL or reduced motion: plain image. Keep text off the image. */
function fxSilk(img, opts) {
  const o = Object.assign({ cols: 20, rows: 26, pull: 1, wind: 0.3, pin: "top" }, opts);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const start = () => {
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl", { premultipliedAlpha: true });
    if (!gl) return;
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:absolute;touch-action:pan-y;cursor:grab";
    img.parentNode.style.position ||= "relative";
    img.after(cv);
    const C = o.cols + 1, Rw = o.rows + 1, n = C * Rw;
    const pos = new Float32Array(n * 3), prev = new Float32Array(n * 3), rest = new Float32Array(n * 3), data = new Float32Array(n * 5), idx = [];
    for (let j = 0; j < o.rows; j++) for (let i = 0; i < o.cols; i++) { const a = j * C + i; idx.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p,u;attribute float l;varying vec2 v;varying float s;void main(){v=u;s=l;gl_Position=vec4(p,0,1);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 v;varying float s;uniform sampler2D t;uniform vec2 c;void main(){vec3 k=texture2D(t,(v-.5)*c+.5).rgb*s;gl_FragColor=vec4(k+pow(max(s-1.,0.),2.)*1.5,1);}"));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); } catch { cv.remove(); return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    for (const [name, size, off] of [["p", 2, 0], ["u", 2, 8], ["l", 1, 16]]) { const at = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 20, off); }
    let W = 0, H = 0, sx = 0, sy = 0, raf = 0, seen = false, last = null, energy = 1, t = 0;
    const pinned = (i, j) => j === 0 && (o.pin === "top" || i === 0 || i === o.cols);
    const place = () => {
      W = img.offsetWidth; H = img.offsetHeight;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      Object.assign(cv.style, { left: img.offsetLeft + "px", top: img.offsetTop + "px", width: W + "px", height: H + "px" });
      cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
      const a = W / H, b = img.naturalWidth / img.naturalHeight;
      gl.uniform2f(gl.getUniformLocation(pr, "c"), a < b ? a / b : 1, a < b ? 1 : b / a);
      sx = (W * 0.9) / o.cols; sy = (H * 0.92) / o.rows; // inset so the fabric has room to swing without clipping
      for (let j = 0; j < Rw; j++) for (let i = 0; i < C; i++) { const k = (j * C + i) * 3; rest[k] = W * 0.05 + i * sx; rest[k + 1] = H * 0.02 + j * sy; rest[k + 2] = 0; }
      pos.set(rest); prev.set(rest); wake();
    };
    const wake = () => { energy = 1; if (!raf && seen) raf = requestAnimationFrame(step); };
    const link = (a, b, len) => {
      const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], d = Math.hypot(dx, dy, dz) || 1, f = ((d - len) / d) * 0.5;
      pos[a] += dx * f; pos[a + 1] += dy * f; pos[a + 2] += dz * f; pos[b] -= dx * f; pos[b + 1] -= dy * f; pos[b + 2] -= dz * f;
    };
    const step = () => {
      t += 0.03; energy = 0;
      for (let j = 0; j < Rw; j++) for (let i = 0; i < C; i++) {
        const k = (j * C + i) * 3;
        for (let d = 0; d < 3; d++) {
          const v = (pos[k + d] - prev[k + d]) * 0.93; prev[k + d] = pos[k + d]; pos[k + d] += v + (rest[k + d] - pos[k + d]) * 0.025;
          energy = Math.max(energy, Math.abs(v));
        }
        if (o.wind) pos[k + 2] += Math.sin(t * 2 + i * 0.45 + j * 0.2) * o.wind * (j / o.rows);
        if (pinned(i, j)) for (let d = 0; d < 3; d++) pos[k + d] = rest[k + d];
      }
      for (let it = 0; it < 2; it++) for (let j = 0; j < Rw; j++) for (let i = 0; i < C; i++) {
        const k = (j * C + i) * 3;
        if (i < o.cols) link(k, k + 3, sx);
        if (j < o.rows) link(k, k + C * 3, sy);
      }
      for (let j = 0; j < Rw; j++) for (let i = 0; i < C; i++) {
        const q = j * C + i, k = q * 3, z = 1 + Math.max(-200, Math.min(200, pos[k + 2])) / 1400;
        const gx = pos[(q + (i < o.cols ? 1 : 0)) * 3 + 2] - pos[(q - (i ? 1 : 0)) * 3 + 2], gy = pos[(q + (j < o.rows ? C : 0)) * 3 + 2] - pos[(q - (j ? C : 0)) * 3 + 2];
        data.set([(((pos[k] - W / 2) * z + W / 2) / W) * 2 - 1, 1 - (((pos[k + 1] - H / 2) * z + H / 2) / H) * 2, i / o.cols, j / o.rows,
          Math.max(0.55, Math.min(1.2, 1 - (gx / sx) * 0.35 - (gy / sy) * 0.2))], q * 5);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      img.style.opacity = 0; // hidden only once the fabric has been drawn
      raf = seen && (o.wind || energy > 0.05) ? requestAnimationFrame(step) : 0;
    };
    cv.addEventListener("pointermove", (e) => {
      const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (last) {
        const dx = x - last[0], dy = y - last[1], r = Math.min(W, H) * 0.3, speed = Math.min(30, Math.hypot(dx, dy));
        for (let k = 0; k < n * 3; k += 3) {
          const q = Math.hypot(pos[k] - x, pos[k + 1] - y) / r;
          if (q < 1) { const f = (1 - q) * (1 - q) * o.pull; pos[k] += dx * f * 0.7; pos[k + 1] += dy * f * 0.5; pos[k + 2] += speed * f * 1.6; }
        }
      }
      last = [x, y]; wake();
    }, { passive: true });
    for (const ev of ["pointerleave", "pointercancel", "pointerup"]) cv.addEventListener(ev, () => (last = null));
    new ResizeObserver(place).observe(img);
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen) wake(); }).observe(cv);
    cv.addEventListener("webglcontextlost", () => { cv.remove(); img.style.opacity = 1; seen = false; });
  };
  img.complete && img.naturalWidth ? start() : img.addEventListener("load", start, { once: true });
}

export default fxSilk;
