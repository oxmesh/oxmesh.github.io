// Flowing glass ridges, blue by day and black by night. A wave follows the scroll,
// and the blog panel shows a live mirror image in light mode.
(() => {
  const root = document.documentElement;
  const scenery = document.querySelector('.scenery');
  const canvas = scenery.querySelector('canvas');
  const sheet = document.querySelector('.sheet');
  const mirror = document.querySelector('.mirror canvas');
  const toggle = document.querySelector('#motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl', {alpha:false, depth:false, antialias:false, powerPreference:'low-power'});
  if (!gl) return;

  const vertex = `
    attribute vec2 corner;
    varying vec2 uv;
    void main() {
      uv = vec2(corner.x, 1. - corner.y);
      gl_Position = vec4(corner*2. - 1., 0., 1.);
    }`;
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform float time;
    uniform vec2 pointer;
    uniform float dark;
    uniform float narrow; // 1 on portrait screens
    uniform float tide; // 0 to 1 with the scroll

    float gaussian(float d) {return exp2(-d*d);}

    // Parallel flutes flare out on the bends of the sheet.
    vec3 crystal(vec2 p,float t,vec3 base,float strength) {
      vec2 offset = (p-vec2(.61+.035*sin(t*.76),.93))*vec2(1.42,1.);
      float arc = atan(offset.x,-offset.y);
      float phase = arc*2.7+.4;
      float radius = .722 + .052*sin(phase-t)+.034*cos(arc*4.2+t*.81)
                    +.024*sin(arc*1.9-t*1.1)+.027*pointer.y;
      float d = length(offset)-radius;
      if (d < -.19) return base;
      float s = arc + .55*d;
      float beam = .5+.5*cos(4.5*s-3.*d-1.2*t+pointer.x*.85);
      float sheen = gaussian((s+.37+.74*sin(.85*t))*2.9);
      float luster = .5+.5*cos(1.6*s+3.*d+.46*t);
      vec3 silver = mix(vec3(.34,.49,.71),vec3(.88,.925,.99),.72*beam+.28*luster);
      vec3 haze = silver*(.018+.094*beam+.045*sheen)*gaussian(d*18.);
      float edge = gaussian(d*400.);
      float flare = .08+.58*sheen+.21*beam;
      vec3 open = base+strength*(haze+edge*silver*flare);
      if (d < -.002) return open;

      float width = .021+.011*(.5+.5*sin(3.1*arc-t*.64));
      float u = log(1.+max(d,0.)*6.)/(6.*width);
      float groove = fract(u);
      float a = u*6.283185;
      float n = sin(a+.64*sin(a-.6));
      float rim = gaussian((groove-.07)*24.);
      float line = gaussian((groove-.91)*14.);
      float roll = .5+.5*cos(3.6*s-10.*d+t*.69);
      float exposed = .5+.5*cos(8.5*s-6.8*d+t);
      float bounce = gaussian((n-.1+roll*.4)*2.2)*(.1+.26*exposed);
      float broad = smoothstep(-.9,1.,n)*(.1+.26*roll);
      float sky = (.15+.85*beam)*(.3+.7*roll);
      float glint = (rim+.3*line)*(.12+.4*roll+.18*beam);
      float decay = exp(-2.6*d);
      float value = glint + (broad+bounce)*(.2+1.2*sky+.39*sheen);
      vec3 reflection = silver*value*decay;
      vec3 frost = vec3(.34,.43,.55)+.08*roll;
      vec3 ink = vec3(.012,.016,.026) + .042*decay*vec3(.80,.87,1.);
      vec3 glass = mix(frost+reflection*.68, ink+reflection, dark);
      return mix(open, mix(base,glass,strength) + strength*(haze+edge*silver*flare), smoothstep(-.002,.002,d));
    }
    // Glass ridges around a calm opening for the text.
    vec3 ridges(vec2 p) {
      float t = time*.34;
      p.x = mix(p.x, .083+.825*p.x, narrow);
      float light = gaussian((p.x-.77-.22*cos(t*.73))*2.9)*gaussian((p.y-.84)*3.);
      float shade = gaussian((p.x-.27-.12*sin(t*.7))*3.3)*gaussian((p.y-.2)*3.1);
      vec3 day = vec3(.645,.71,.793) + vec3(.105,.093,.081)*light + vec3(.088,.083,.07)*shade;
      vec3 night = vec3(.030,.037,.055) + vec3(.048,.065,.092)*light + vec3(.036,.047,.069)*shade;
      vec3 base = mix(day,night,dark);
      vec3 rgb = crystal(p,t,base,1.);
      vec2 upper = (1.-p)*vec2(.83,.68)+vec2(.135,.44);
      return crystal(upper,-t*.64+2.,rgb,.38*(1.-smoothstep(.16,.65,upper.x)));
    }

    void main() {
      // A liquid front pours down as the page scrolls, bending what it touches.
      float x = uv.x-.5;
      float front = mix(-.25,1.25,tide) + .13*x*x + .045*sin(uv.x*4.2+time*.5) + .02*sin(uv.x*9.5-time*.7);
      float depth = front-uv.y;
      float bend = .06*exp(-depth*depth*420.);
      vec3 color = ridges(vec2(uv.x, 1.-uv.y+bend));

      vec3 pool = mix(vec3(.655,.722,.808), vec3(.035,.042,.058), dark);
      vec3 under = mix(pool, color, .2);
      color *= 1. - mix(.07,.4,dark)*exp(min(depth,0.)*16.)*step(depth,0.);
      color = mix(color, under, smoothstep(0.,.006,depth));
      float shine = .45+.55*sin(uv.x*5.-time*.6);
      color += mix(.55,1.,dark)*vec3(.86,.92,1.)*(exp(-pow((depth-.005)*320.,2.))*(.35+.5*shine)
             + exp(-pow((depth-.03)*60.,2.))*.13*shine);
      gl_FragColor = vec4(color,1.);
    }`;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Scene shader:', gl.getProgramInfoLog(program));
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0,2,0,0,2]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = name => gl.getUniformLocation(program, name);
  const uTime = at('time'), uPointer = at('pointer'), uDark = at('dark'), uTide = at('tide'), uNarrow = at('narrow');

  // Keep this canvas transparent. When it was opaque, Chrome could treat the area as
  // covered and skip repainting behind it, leaving trails while scrolling.
  const reflection = mirror?.getContext('2d');
  let frame, previous, time = 0, lost = false;
  let x = 0, y = 0, toX = 0, toY = 0;
  let sheetVisible = false;
  let tide = 0;
  const scrolled = () => {
    if (!mirror) return 0; // posts keep a still backdrop while reading
    const t = Math.min(1, Math.max(0, scrollY/(innerHeight*.85)));
    return t*t*(3-2*t);
  };

  const saved = () => { try { return localStorage.getItem('meshaal-motion'); } catch { return null; } };
  const shouldStop = () => saved() ? saved() === 'paused' : reduce.matches;
  let stopped = shouldStop();

  function draw() {
    if (lost) return;
    gl.uniform1f(uTime, time);
    gl.uniform2f(uPointer, x, y);
    gl.uniform1f(uDark, root.dataset.theme === 'dark' ? 1 : 0);
    if (reflection && root.dataset.theme !== 'dark' && (sheetVisible || stopped)) {
      // The mirror shows the ridges without the wave, which would cut across the text.
      gl.uniform1f(uTide, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      reflection.setTransform(-1,0,0,1,mirror.width,0);
      reflection.drawImage(canvas, 0, 0, mirror.width, mirror.height);
    }
    gl.uniform1f(uTide, tide);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(.1, (now - (previous ?? now))/1000);
    previous = now;
    time += dt;
    const ease = 1 - Math.exp(-dt*3);
    x += (toX-x)*ease;
    y += (toY-y)*ease;
    tide += (scrolled()-tide)*(1-Math.exp(-dt*9));
    draw();
  }
  function update() {
    cancelAnimationFrame(frame);
    previous = null;
    toggle.title = stopped ? 'Play background' : 'Pause background';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.classList.toggle('still', stopped);
    if (stopped) tide = scrolled();
    draw();
    if (!stopped && !document.hidden && !lost) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const w = scenery.clientWidth, h = scenery.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(1800000/Math.max(1,w*h)));
    canvas.width = Math.round(w*ratio);
    canvas.height = Math.round(h*ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uNarrow, Math.max(0, Math.min(1, (1.04-w/h)*2)));
    const scale = Math.min(devicePixelRatio, 1.5);
    if (mirror) mirror.width = Math.max(1, Math.round(mirror.clientWidth*scale));
    if (mirror) mirror.height = Math.max(1, Math.round(mirror.clientHeight*scale));
    draw();
  }

  const sizes = new ResizeObserver(resize);
  sizes.observe(scenery);
  if (mirror) sizes.observe(sheet);
  new IntersectionObserver(([entry]) => { sheetVisible = entry.isIntersecting; }).observe(sheet);
  // The mirror is hidden, so has no size, until light mode is on.
  new MutationObserver(resize).observe(root, {attributeFilter:['data-theme']});
  addEventListener('scroll', () => {
    if (stopped) { tide = scrolled(); draw(); }
  }, {passive:true});
  document.addEventListener('visibilitychange', update);
  reduce.addEventListener('change', () => { stopped = shouldStop(); update(); });
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    try { localStorage.setItem('meshaal-motion', stopped ? 'paused' : 'playing'); } catch {}
    update();
  });
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    toX = event.clientX/innerWidth - .5;
    toY = event.clientY/innerHeight - .5;
    const box = sheet.getBoundingClientRect();
    sheet.style.setProperty('--glint-x', event.clientX - box.left + 'px');
    sheet.style.setProperty('--glint-y', event.clientY - box.top + 'px');
  }, {passive:true});
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    cancelAnimationFrame(frame);
    root.classList.remove('live');
    toggle.hidden = true;
  });
  tide = scrolled();
  resize();
  update();
  toggle.hidden = false;
  root.classList.add('live');
})();
