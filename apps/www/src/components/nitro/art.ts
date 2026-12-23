import fragment from "./mark.frag?raw";

const vertex = `attribute vec2 a;
varying vec2 v;
void main(){gl_Position=vec4(a,0.,1.);v=vec2(a.x,-a.y)*.5+.5;}`;

async function image(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

function programFor(gl: WebGLRenderingContext, images: HTMLImageElement[]) {
  const program = gl.createProgram();
  if (!program) return null;
  function attach(type: number, code: string) {
    const shader = gl.createShader(type);
    if (!shader || !program) return;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  for (const [i, source] of images.entries()) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(gl.getUniformLocation(program, i ? "maskTex" : "skin"), i);
  }
  return program;
}

// All four canvases share the decoded files. A single frame loop runs only for visible art.
export async function mountArt(container: HTMLElement, still: () => boolean) {
  const images = await Promise.all([
    image("/assets/nitro/v4.png"),
    image("/assets/nitro/coverview-mark.svg"),
  ]);
  const views = new Map<HTMLCanvasElement, (now: number) => void>();
  const visible = new Set<HTMLCanvasElement>();
  let frame = 0;
  function tick(now: number) {
    frame = 0;
    if (document.hidden) return;
    for (const canvas of visible) views.get(canvas)?.(now);
    if (visible.size && !still()) resume();
  }
  function resume() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(
    (records) => {
      for (const { target, isIntersecting } of records) {
        if (!(target instanceof HTMLCanvasElement)) continue;
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      }
      resume();
    },
    { rootMargin: "70px" },
  );
  const sizes = new ResizeObserver(resume);
  const skins = new MutationObserver(resume);
  for (const canvas of container.querySelectorAll<HTMLCanvasElement>("canvas.n-art")) {
    const el = canvas.parentElement;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
    if (!el || !gl) continue;
    const disc = el.classList.contains("n-profile-disc");
    let mx = 0.5,
      my = 0.5;
    el.addEventListener("pointermove", (event) => {
      const box = el.getBoundingClientRect();
      mx = (event.clientX - box.x) / box.width;
      my = (event.clientY - box.y) / box.height;
    });
    el.addEventListener("pointerleave", () => {
      mx = my = 0.5;
    });
    function setup(context: WebGLRenderingContext, parent: HTMLElement) {
      const program = programFor(context, images);
      if (!program) return;
      const uniform = (name: string) => context.getUniformLocation(program, name);
      context.uniform1f(uniform("mode"), disc ? 3 : 1);
      const tone = uniform("palette"),
        pointer = uniform("mouse"),
        clock = uniform("t");
      let x = 0.5,
        y = 0.5,
        time = 0,
        previous = 0;
      let sun = Number(parent.dataset.skin === "retraite"),
        iris = Number(parent.dataset.skin === "independants");
      views.set(canvas, (now) => {
        const frozen = still();
        if (!frozen && now - previous < (disc ? 48 : 32)) return;
        const ratio = Math.min(2.5, Math.max(1.5, devicePixelRatio));
        const w = Math.round(canvas.clientWidth * ratio),
          h = Math.round(canvas.clientHeight * ratio);
        if (!w || !h) return;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        context.viewport(0, 0, w, h);
        if (!frozen) {
          time += Math.min(0.06, (now - previous) / 1000);
          x += (mx - x) * 0.12;
          y += (my - y) * 0.12;
        }
        previous = now;
        const amount = frozen ? 1 : 0.19;
        sun += (Number(parent.dataset.skin === "retraite") - sun) * amount;
        iris += (Number(parent.dataset.skin === "independants") - iris) * amount;
        context.uniform2f(tone, sun, iris);
        context.uniform2f(pointer, x, y);
        context.uniform1f(clock, time);
        context.drawArrays(context.TRIANGLES, 0, 3);
        parent.classList.add("has-art");
      });
      resume();
    }
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      el.classList.remove("has-art");
      views.delete(canvas);
      observer.unobserve(canvas);
      visible.delete(canvas);
    });
    canvas.addEventListener("webglcontextrestored", () => {
      setup(gl, el);
      observer.observe(canvas);
    });
    setup(gl, el);
    observer.observe(canvas);
    sizes.observe(canvas);
    skins.observe(el, { attributes: true, attributeFilter: ["data-skin"] });
  }
  document.addEventListener("visibilitychange", resume);
  document.addEventListener("nitro-motion", resume);
}
