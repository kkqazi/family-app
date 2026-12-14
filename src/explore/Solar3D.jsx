import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PLANETS, MOON } from './data.js';
import { tex, markSeen, auto } from './media.js';
import { say, hush } from '../kids/kit.jsx';
import { Volume2, X, Pause, Play } from 'lucide-react';

/* A real 3D solar system: drag to turn, pinch to zoom, tap a planet to fly to it.
 * Planet surfaces are real maps made from spacecraft pictures (Solar System Scope, CC BY 4.0).
 * Sizes and distances are squashed so everything fits on screen. */
export default function Solar3D() {
  const host = useRef(null), api = useRef({});
  const [sel, setSel] = useState(null);
  const [paused, setPaused] = useState(false);
  const [fail, setFail] = useState(false);
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    const el = host.current; let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { setFail(true); return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
    cam.position.set(0, 38, 92);
    const ctl = new OrbitControls(cam, renderer.domElement);
    ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 3; ctl.maxDistance = 220; ctl.enablePan = false;
    const loader = new THREE.TextureLoader();
    const T = n => { const t = loader.load(tex(n)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

    // Milky Way all around us
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.MeshBasicMaterial({ map: T('stars_milky_way'), side: THREE.BackSide }));
    scene.add(sky);
    scene.add(new THREE.AmbientLight(0xffffff, 0.22));
    const sunLight = new THREE.PointLight(0xfff2d6, 2.6, 0, 0); scene.add(sunLight);

    const bodies = [];
    PLANETS.forEach((p, i) => {
      const pivot = new THREE.Object3D(); pivot.rotation.y = i * 1.7; scene.add(pivot);
      const mat = p.id === 'sun' ? new THREE.MeshBasicMaterial({ map: T(p.tex) }) : new THREE.MeshStandardMaterial({ map: T(p.tex), roughness: 1, metalness: 0 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.r, 64, 40), mat);
      mesh.position.x = p.d; mesh.userData = p; pivot.add(mesh);
      if (p.id === 'sun') {   // soft glow
        const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
        gr.addColorStop(0, 'rgba(255,220,140,0.9)'); gr.addColorStop(0.4, 'rgba(255,170,60,0.35)'); gr.addColorStop(1, 'rgba(255,140,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(26, 26, 1); mesh.add(glow);
      }
      if (p.clouds) { const cl = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.015, 48, 32), new THREE.MeshStandardMaterial({ alphaMap: loader.load(tex(p.clouds)), color: 0xffffff, transparent: true, depthWrite: false })); mesh.add(cl); mesh.userData.cloudMesh = cl; }
      if (p.ring) {
        const g = new THREE.RingGeometry(p.r * 1.25, p.r * 2.3, 96); const pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
        for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k); uv.setXY(k, (v.length() - p.r * 1.25) / (p.r * 1.05), 0.5); }
        const ring = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: T(p.ring), side: THREE.DoubleSide, transparent: true, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2 + 0.47; mesh.add(ring);
      }
      if (p.id === 'earth') {
        const mp = new THREE.Object3D(); mesh.add(mp);
        const moon = new THREE.Mesh(new THREE.SphereGeometry(MOON.r, 32, 24), new THREE.MeshStandardMaterial({ map: T(MOON.tex), roughness: 1 }));
        moon.position.x = 2.2; moon.userData = { ...MOON, isMoon: true }; mp.add(moon); bodies.push({ mesh: moon, pivot: mp, p: { ...MOON, p: 13 } });
      }
      if (p.d) {   // faint orbit line
        const pts = []; for (let a = 0; a <= 128; a++) pts.push(new THREE.Vector3(Math.cos(a / 128 * Math.PI * 2) * p.d, 0, Math.sin(a / 128 * Math.PI * 2) * p.d));
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x8fa4ff, transparent: true, opacity: 0.18 })));
      }
      bodies.push({ mesh, pivot, p });
    });

    const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    size(); const ro = new ResizeObserver(size); ro.observe(el);

    // tap to pick (ignore drags)
    const ray = new THREE.Raycaster(), m2 = new THREE.Vector2(); let down = null;
    const onDown = e => { down = [e.clientX, e.clientY]; };
    const onUp = e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
      const r = renderer.domElement.getBoundingClientRect(); m2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(m2, cam);
      const hit = ray.intersectObjects(bodies.map(b => b.mesh), false)[0];
      if (hit) api.current.focus(hit.object.userData.id);
    };
    renderer.domElement.addEventListener('pointerdown', onDown); renderer.domElement.addEventListener('pointerup', onUp);

    let target = null, t0 = performance.now(), raf = 0, speed = 1;
    const wp = new THREE.Vector3();
    api.current.focus = id => { const b = bodies.find(x => x.mesh.userData.id === id); target = b || null; setSel(b ? b.mesh.userData : null); setReveal(false); if (b) markSeen('planet:' + id); };
    api.current.home = () => { target = null; setSel(null); cam.position.set(0, 38, 92); ctl.target.set(0, 0, 0); };
    api.current.setSpeed = s => { speed = s; };
    const loop = now => {
      const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
      bodies.forEach(b => {
        b.pivot.rotation.y += dt * 0.12 * (b.p.p || 0) * speed;
        b.mesh.rotation.y += dt * (b.p.id === 'sun' ? 0.05 : 0.35) * (speed ? 1 : 0.3);
        if (b.mesh.userData.cloudMesh) b.mesh.userData.cloudMesh.rotation.y += dt * 0.05;
      });
      if (target) {   // glide the camera to the chosen planet, then follow it
        target.mesh.getWorldPosition(wp);
        const r = target.mesh.userData.r || 1, toSun = wp.lengthSq() > 0.01 ? wp.clone().multiplyScalar(-1).normalize() : new THREE.Vector3(0, 0, 1), side = new THREE.Vector3(-toSun.z, 0, toSun.x);
        const want = wp.clone().add(toSun.multiplyScalar(r * 3.4)).add(side.multiplyScalar(r * 1.6)).add(new THREE.Vector3(0, r * 1.2, 0));   // sunny side
        cam.position.lerp(want, 0.06); ctl.target.lerp(wp, 0.12);
      }
      ctl.update(); renderer.render(scene, cam); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const vis = () => { if (document.hidden) cancelAnimationFrame(raf); else { t0 = performance.now(); raf = requestAnimationFrame(loop); } };
    document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', vis); ctl.dispose(); renderer.dispose(); el.innerHTML = ''; hush(); };
  }, []);

  useEffect(() => { if (sel) auto(sel.name + '. ' + sel.facts[0]); }, [sel && sel.id]);
  useEffect(() => { api.current.setSpeed && api.current.setSpeed(paused ? 0 : 1); }, [paused]);

  if (fail) return <div className="ex-empty">This device can’t show 3D. Try the telescope pictures instead.</div>;
  return <div className="s3">
    <div ref={host} className="s3-gl" />
    <div className="s3-bar">{[...PLANETS, MOON].map(p => <button key={p.id} className={sel && sel.id === p.id ? 'on' : ''} onClick={() => api.current.focus(p.id)}>{p.name.replace('The ', '')}</button>)}</div>
    <button className="s3-pause" onClick={() => setPaused(!paused)} aria-label={paused ? 'Play' : 'Pause'}>{paused ? <Play /> : <Pause />}</button>
    {!sel && <p className="s3-hint">Drag to spin · pinch to zoom · tap a planet</p>}
    {sel && <div className="s3-card">
      <div className="s3-h"><h2>{sel.name}</h2><button className="ex-say" onClick={() => say(sel.name + '. ' + sel.facts.join(' ') + (sel.wow ? ' ' + sel.wow : ''))} aria-label="Read it"><Volume2 /></button><button className="ex-x" onClick={() => { hush(); api.current.home(); }} aria-label="Back to the whole solar system"><X /></button></div>
      <ul>{sel.facts.map(f => <li key={f}>{f}</li>)}</ul>
      {sel.wow && <p className="s3-wow">{sel.wow}</p>}
      {sel.g && <p className="s3-g">Gravity: {sel.g} m/s² — {sel.g < 9.81 ? `you would jump about ${(9.81 / sel.g).toFixed(1)}× higher than on Earth` : sel.g > 9.81 ? `you would feel ${(sel.g / 9.81).toFixed(1)}× heavier` : 'just right for us'}.</p>}
      {sel.ask && <div className="ex-ask"><b>{sel.ask}</b>{reveal ? <p>{sel.answer}</p> : <button className="ex-btn sm" onClick={() => { setReveal(true); say(sel.answer); }}>Tell me</button>}</div>}
    </div>}
    <p className="ex-credit">Planet maps: Solar System Scope (CC BY 4.0). Not to scale.</p>
  </div>;
}
