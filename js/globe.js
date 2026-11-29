/* F4 listener globe: three.js Earth in space, built the same way as the Dungeon Sampler World Radio globe
   (NASA Blue Marble day map, Black Marble city lights on the real night side, clouds, ocean glint, light-blue
   atmosphere glow, starfield, slow auto-spin, drag to turn). Listener dots come only from /api/public/map
   (via app.js -> ETB_GLOBE.setPoints). three.js r171 is vendored and loaded lazily when the map section is near.
   No WebGL -> the flat atlas image stays as the fallback. */
(() => {
  const D = Math.PI / 180, ACC = 0x7ec8e3, TEX = 'assets/earth/', V = '?v=20261129-globe1';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pending = null, api = null, started = false;
  const hasGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } };
  // lon/lat -> unit sphere, matching three's SphereGeometry UV layout (u=0 at lon -180)
  const xyz = (lon, lat, r = 1) => { const p = (lon + 180) * D, t = (90 - lat) * D; return [-r * Math.cos(p) * Math.sin(t), r * Math.cos(t), r * Math.sin(p) * Math.sin(t)]; };
  function subsolar(d = new Date()) { const day = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, decl = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365);
    const h = d.getUTCHours() + d.getUTCMinutes() / 60; let lon = (12 - h) * 15; lon = ((lon + 180) % 360 + 360) % 360 - 180; return [lon, decl]; }

  const EARTH_VS = `varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const EARTH_FS = `uniform sampler2D dayMap; uniform sampler2D nightMap; uniform sampler2D waterMap; uniform sampler2D bumpMap;
uniform vec3 sunDir; uniform vec2 texel; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 N=normalize(vN);
  float h0=texture2D(bumpMap,vUv).r, hx=texture2D(bumpMap,vUv+vec2(texel.x,0.0)).r, hy=texture2D(bumpMap,vUv+vec2(0.0,texel.y)).r;
  vec3 east=normalize(cross(vec3(0.0,1.0,0.0),N)+vec3(1e-4)); vec3 north=normalize(cross(N,east));
  vec3 Nb=normalize(N-(east*(hx-h0)-north*(hy-h0))*3.0);
  vec3 V=normalize(cameraPosition-vW);
  float ndl=dot(Nb,sunDir), ndlS=dot(N,sunDir);
  vec3 day=texture2D(dayMap,vUv).rgb, night=texture2D(nightMap,vUv).rgb; float water=texture2D(waterMap,vUv).r;
  float lit=smoothstep(-0.12,0.25,ndlS);
  vec3 col=day*(0.3+0.9*clamp(ndl,0.0,1.0));
  col+=night*vec3(1.2,1.08,0.85)*(1.0-lit)*1.5;
  vec3 H=normalize(sunDir+V);
  col+=vec3(1.0,0.97,0.9)*pow(max(dot(N,H),0.0),140.0)*water*0.3*smoothstep(0.0,0.2,ndlS);
  float fres=pow(1.0-max(dot(N,V),0.0),2.5);
  col=mix(col,vec3(0.49,0.78,0.89),fres*0.6*smoothstep(-0.35,0.4,ndlS)+fres*0.12);
  gl_FragColor=vec4(col,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
  const CLOUD_FS = `uniform sampler2D cloudMap; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ float a=texture2D(cloudMap,vUv).r; float lit=0.2+0.8*smoothstep(-0.1,0.35,dot(normalize(vN),sunDir)); gl_FragColor=vec4(vec3(lit),a*0.5);
  #include <colorspace_fragment>
}`;
  const ATMO_VS = `varying vec3 vN; varying vec3 vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const ATMO_FS = `uniform vec3 sunDir; uniform vec3 uGlow; varying vec3 vN; varying vec3 vW;
void main(){ vec3 dir=normalize(vW-cameraPosition); float b=length(cross(dir,-cameraPosition)); float t=clamp((1.1-b)/0.1,0.0,1.0);
  float i=pow(t,2.0)*1.2; float day=0.45+0.55*smoothstep(-0.35,0.3,dot(normalize(vN),sunDir)); gl_FragColor=vec4(uGlow*i*day,i*day); }`;
  const SIG_VS = `attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uScale; varying float vPulse; varying float vFace;
void main(){ vFace=smoothstep(0.2,0.42,dot(normalize(position),normalize(cameraPosition))); vec4 mv=modelViewMatrix*vec4(position,1.0); vPulse=0.7+0.3*sin(uTime*2.2+aPhase); gl_PointSize=aSize*uScale*(0.85+0.3*vPulse)/-mv.z; gl_Position=projectionMatrix*mv; }`;
  const SIG_FS = `uniform vec3 uColor; varying float vPulse; varying float vFace;
void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p); if(d>0.5) discard; float core=smoothstep(0.17,0.0,d); float ring=smoothstep(0.05,0.0,abs(d-0.36))*0.8; float glow=smoothstep(0.5,0.0,d)*0.45;
  gl_FragColor=vec4(mix(uColor,vec3(1.0),core*0.75),(core+glow+ring)*vPulse*vFace); }`;

  function mount(THREE, host) {
    const cv = document.createElement('canvas'); cv.className = 'globe-cv'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
    const renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor(0x02040a, 1); renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.05, 200);
    // stars
    const N = 2200, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), ss = new Float32Array(N);
    for (let i = 0; i < N; i++) { const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, r = 60 + Math.random() * 30, s = Math.sqrt(1 - u * u);
      sp.set([r * s * Math.cos(t), r * u, r * s * Math.sin(t)], i * 3); const k = Math.random(), tint = k < .2 ? [.72, .86, 1] : k < .26 ? [1, .92, .8] : [1, 1, 1], b = .35 + Math.pow(Math.random(), 3) * .65;
      sc.set([tint[0] * b, tint[1] * b, tint[2] * b], i * 3); ss[i] = .6 + Math.pow(Math.random(), 6) * 2.4; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3)); sg.setAttribute('aSize', new THREE.BufferAttribute(ss, 1));
    scene.add(new THREE.Points(sg, new THREE.ShaderMaterial({uniforms: {uDpr: {value: renderer.getPixelRatio()}}, transparent: true, depthWrite: false,
      vertexShader: 'attribute float aSize; attribute vec3 color; uniform float uDpr; varying vec3 vC; void main(){ vC=color; gl_PointSize=aSize*uDpr*1.3; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor=vec4(vC,smoothstep(0.5,0.0,d)); }'})));
    // earth
    const loader = new THREE.TextureLoader(), aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy()); let loaded = 0;
    const tex = (n, srgb) => { const t = loader.load(TEX + n + V, () => { if (++loaded >= 5) host.classList.add('globe-ready'); }); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
    const sun = new THREE.Vector3(...xyz(...subsolar())).normalize();
    const earthU = {dayMap: {value: tex('earth-day-2k.jpg', true)}, nightMap: {value: tex('earth-night-2k.jpg', true)}, waterMap: {value: tex('earth-water-2k.jpg')},
      bumpMap: {value: tex('earth-bump-2k.jpg')}, sunDir: {value: sun}, texel: {value: new THREE.Vector2(1 / 2048, 1 / 1024)}};
    const globe = new THREE.Group(); scene.add(globe);
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.ShaderMaterial({uniforms: earthU, vertexShader: EARTH_VS, fragmentShader: EARTH_FS})));
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 64), new THREE.ShaderMaterial({uniforms: {cloudMap: {value: tex('clouds-2k.jpg')}, sunDir: {value: sun}},
      vertexShader: EARTH_VS, fragmentShader: CLOUD_FS, transparent: true, depthWrite: false})); globe.add(clouds);
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 96, 64), new THREE.ShaderMaterial({uniforms: {sunDir: {value: sun}, uGlow: {value: new THREE.Color(ACC)}},
      vertexShader: ATMO_VS, fragmentShader: ATMO_FS, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})));
    // listener markers: pulsing light-blue points + a short signal beam from the ground
    const sigU = {uTime: {value: 0}, uScale: {value: 1}, uColor: {value: new THREE.Color(ACC)}};
    const sigMat = new THREE.ShaderMaterial({uniforms: sigU, vertexShader: SIG_VS, fragmentShader: SIG_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending});
    const beamMat = new THREE.ShaderMaterial({uniforms: {uColor: {value: new THREE.Color(ACC)}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vF; void main(){ vF=smoothstep(0.2,0.42,dot(normalize(position),normalize(cameraPosition))); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uColor; varying float vF; void main(){ gl_FragColor=vec4(uColor,0.75*vF); }'});
    let sig = null, beams = null, labels = [];
    const labelBox = host.querySelector('.globe-labels');
    function setPoints(pts) {
      if (sig) { globe.remove(sig); sig.geometry.dispose(); } if (beams) { globe.remove(beams); beams.geometry.dispose(); }
      const n = pts.length, pos = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n), bp = new Float32Array(n * 6);
      pts.forEach((p, i) => { const L = p.listeners || 1, h = 1.014 + Math.min(.05, .015 + Math.sqrt(L) * .005);
        pos.set(xyz(p.lon, p.lat, h), i * 3); size[i] = 24 + Math.min(40, Math.sqrt(L) * 6); ph[i] = (i * 2.399) % 6.283;
        bp.set(xyz(p.lon, p.lat, 1.0), i * 6); bp.set(xyz(p.lon, p.lat, h), i * 6 + 3); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
      sig = new THREE.Points(g, sigMat); sig.renderOrder = 3; globe.add(sig);
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); beams = new THREE.LineSegments(bg, beamMat); beams.renderOrder = 2; globe.add(beams);
      labelBox.innerHTML = ''; labels = pts.filter(p => p.label).sort((a, b) => b.listeners - a.listeners).slice(0, 12).map(p => { const e = document.createElement('span'); e.textContent = `${p.label} · ${p.listeners}`; labelBox.appendChild(e);
        return {e, v: new THREE.Vector3(...xyz(p.lon, p.lat, 1.02)), w: 0}; });
      // face the biggest crowd once real points arrive
      if (n && !touched) { const top = pts.reduce((a, b) => (b.listeners > a.listeners ? b : a)); target.lon = top.lon; target.lat = Math.max(-35, Math.min(45, top.lat * .7)); }
    }
    // camera control: yaw/pitch around the globe; auto-spin; drag turns (vertical page scroll stays native)
    let touched = false, dragging = false, lx = 0, ly = 0, idleAt = 0;
    const target = {lon: -98, lat: 24}, cur = {lon: -98, lat: 24};
    cv.addEventListener('pointerdown', e => { dragging = true; touched = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture?.(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!dragging) return; const k = 180 / Math.max(240, cv.clientWidth);
      target.lon -= (e.clientX - lx) * k * 1.1; target.lat = Math.max(-60, Math.min(70, target.lat + (e.clientY - ly) * k * (e.pointerType === 'touch' ? 0 : .8))); lx = e.clientX; ly = e.clientY; });
    const up = () => { dragging = false; idleAt = performance.now(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
      const fit = 1.2 / (Math.tan(18 * D) * Math.min(1, w / h)); camera.position.setLength(fit); camera.updateProjectionMatrix(); sigU.uScale.value = h * renderer.getPixelRatio() * .0026; }
    camera.position.set(0, 0, 3.2);
    const ro = new ResizeObserver(resize); ro.observe(host); resize();
    let raf = 0, last = performance.now(), vis = false, t0 = last;
    const tmp = new THREE.Vector3(), camDir = new THREE.Vector3();
    function frame(now) {
      raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!dragging && !RM && now - idleAt > 2500) target.lon += dt * 5;
      cur.lon += (target.lon - cur.lon) * Math.min(1, dt * 6); cur.lat += (target.lat - cur.lat) * Math.min(1, dt * 6);
      const p = new THREE.Vector3(...xyz(cur.lon, cur.lat, camera.position.length())); camera.position.copy(p); camera.lookAt(0, 0, 0);
      clouds.rotation.y += dt * .004; sigU.uTime.value = (now - t0) / 1000;
      renderer.render(scene, camera);
      if (labels.length) { const w = cv.clientWidth, h = cv.clientHeight; camDir.copy(camera.position).normalize();
        const placed = [];
        for (const l of labels) { const facing = l.v.clone().normalize().dot(camDir); tmp.copy(l.v).project(camera);
          const x = (tmp.x + 1) / 2 * w, y = (1 - tmp.y) / 2 * h; if (!l.w) l.w = l.e.offsetWidth || 90; const lh = l.e.offsetHeight || 20;
          const r = [x + 8, y - 30, x + 8 + l.w, y - 30 + lh], hit = placed.some(q => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3]);
          const op = facing > .4 && !hit ? Math.min(1, (facing - .4) * 4) : 0; if (op > 0) placed.push(r);
          l.e.style.opacity = op; l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } }
      if (vis && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const go = () => { if (!raf && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(es => { vis = es.some(e => e.isIntersecting); go(); }, {threshold: .01}).observe(host);
    document.addEventListener('visibilitychange', go);
    return {setPoints};
  }

  function start(host) {
    if (started) return; started = true;
    const flat = () => document.querySelector('.atlas')?.classList.remove('globe-mode');
    if (!hasGL()) return flat();
    import('./vendor/three-r171/three.module.min.js').then(THREE => {
      api = mount(THREE, host);
      if (pending) api.setPoints(pending);
    }).catch(e => { console.warn('globe unavailable', e); flat(); });
  }
  window.ETB_GLOBE = {
    setPoints(pts) { pending = pts; if (api) api.setPoints(pts); },
    init() { const host = document.querySelector('.globe'); if (!host) return;
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(host); } }, {rootMargin: '600px'}); io.observe(host); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => ETB_GLOBE.init()); else ETB_GLOBE.init();
})();
