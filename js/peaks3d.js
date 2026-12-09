/* peaks3d.js: the biggest flow of every year, for both rivers, as a 3D bar chart in Three.js.
   Each column is one year. Its height is that year's peak as a share of the river's own
   record, so the tallest column in each row is the record year (drawn in red).
   Drag to turn it, scroll or pinch to zoom, hover or tab to a year to read the number.
   It renders only when something changes and only when it is on screen, to keep the page smooth. */
const Peaks3D = (() => {
  let three = null; // { renderer, scene, camera, controls, bars, ... } once built

  const RECORD = '#B00000';
  const H = 6;       // height of a record column in scene units
  const GAP = 0.32;  // space between columns

  function build(wrap, rivers) {
    if (typeof THREE === 'undefined') { wrap.closest('.card').hidden = true; return; }
    const canvas = wrap.querySelector('canvas');
    const tip = wrap.querySelector('.p3-tip');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 200);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xfcf2b8, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 0.6);
    sun.position.set(-8, 14, 10);
    scene.add(sun);

    // Years present in both rows, oldest on the left
    const years = [...new Set(rivers.flatMap(r => r.annual.map(a => a.year)))].sort((a, b) => a - b);
    const width = years.length * (1 + GAP);
    const x0 = -width / 2 + 0.5;

    // Floor and a faint line at 25, 50 and 75 % of the record on the back wall
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 2, rivers.length * 3 + 2),
      new THREE.MeshLambertMaterial({ color: 0xffffff })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 });
    const backZ = -rivers.length * 1.5 - 0.6;
    [0.25, 0.5, 0.75, 1].forEach(f => {
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-width / 2 - 0.5, f * H, backZ), new THREE.Vector3(width / 2 + 0.5, f * H, backZ)
      ]);
      scene.add(new THREE.Line(g, lineMat));
    });

    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0); // grow from the floor
    const bars = [];
    rivers.forEach((r, row) => {
      const z = ((rivers.length - 1) / 2 - row) * 3; // first river in front
      const top = Math.max(...r.annual.map(a => a.max));
      const base = new THREE.Color(r.colour);
      r.annual.forEach(a => {
        const isRecord = a.max === top;
        const mat = new THREE.MeshLambertMaterial({ color: isRecord ? new THREE.Color(RECORD) : base.clone() });
        const m = new THREE.Mesh(box, mat);
        m.position.set(x0 + years.indexOf(a.year) * (1 + GAP), 0, z);
        m.scale.set(1, Math.max(0.05, (a.max / top) * H), 1.6);
        m.userData = { ...a, river: r.name, share: a.max / top, isRecord, colour: mat.color.clone() };
        scene.add(m);
        bars.push(m);
      });
    });

    const controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = !reduce;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 14;
    controls.maxDistance = 60;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.target.set(0, H * 0.6, 0);
    camera.position.set(-width * 0.1, H * 1.8, width * 0.68);
    controls.update();

    // Text labels are HTML, placed over the canvas each time the view changes
    const labels = [];
    const addLabel = (text, pos, cls) => {
      const el = document.createElement('span');
      el.className = 'p3-label ' + cls; el.textContent = text; el.setAttribute('aria-hidden', 'true');
      wrap.appendChild(el); labels.push({ el, pos });
    };
    const frontZ = (rivers.length - 1) / 2 * 3 + 1.4;
    years.forEach((y, i) => { if (y % 4 === 1 || i === years.length - 1) addLabel(String(y), new THREE.Vector3(x0 + i * (1 + GAP), 0, frontZ), 'p3-year'); });
    rivers.forEach((r, row) => addLabel(r.name, new THREE.Vector3(-width / 2 - 1.2, 0.2, ((rivers.length - 1) / 2 - row) * 3), 'p3-row'));
    [0.5, 1].forEach(f => addLabel(f === 1 ? (typeof LANG_NE !== 'undefined' && LANG_NE ? 'रेकर्ड' : 'record') : '50%', new THREE.Vector3(width / 2 + 0.9, f * H, backZ), 'p3-grid'));

    three = { labels, renderer, scene, camera, controls, bars, canvas, tip, wrap, years, rivers, visible: false, dirty: true, active: null, home: camera.position.clone(), k: 1 };

    const resize = () => {
      const w = wrap.clientWidth, h = Math.round(Math.min(420, Math.max(w < 600 ? 240 : 320, w * 0.3)));
      renderer.setSize(w, h, false);
      canvas.style.height = h + 'px';
      camera.aspect = w / h;
      // On narrow screens pull the camera back so all the years still fit
      const k = Math.max(1, 2.5 / camera.aspect);
      if (k !== three.k) {
        camera.position.copy(three.home).sub(controls.target).multiplyScalar(k).add(controls.target);
        controls.maxDistance = 60 * k;
        three.k = k;
        controls.update();
      }
      camera.updateProjectionMatrix();
      three.dirty = true;
    };
    resize();
    new ResizeObserver(resize).observe(wrap);
    controls.addEventListener('change', () => { three.dirty = true; });

    // Hover a column to read it
    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      ptr.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(bars)[0];
      highlight(hit ? hit.object : null, e.clientX - rect.left, e.clientY - rect.top);
    });
    canvas.addEventListener('pointerleave', () => highlight(null));

    // Keyboard: left and right arrows step through the years, up and down swap rivers
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', e => {
      const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!keys[e.key]) return;
      e.preventDefault();
      const cur = three.active || bars.find(b => b.userData.isRecord);
      const [dx, dr] = keys[e.key];
      const ri = rivers.findIndex(r => r.name === cur.userData.river) + dr;
      const yi = years.indexOf(cur.userData.year) + dx;
      const next = bars.find(b => b.userData.river === (rivers[ri] || {}).name && b.userData.year === years[yi]);
      if (next) highlight(next);
    });
    canvas.addEventListener('blur', () => highlight(null));

    // Only draw while the chart is on screen
    new IntersectionObserver(([en]) => { three.visible = en.isIntersecting; if (three.visible) three.dirty = true; })
      .observe(wrap);
    if (!reduce) introGrow(); else three.dirty = true;
    loop();
  }

  function highlight(bar, px, py) {
    const t = three;
    if (t.active && t.active !== bar) t.active.material.color.copy(t.active.userData.colour);
    t.active = bar;
    if (!bar) { t.tip.hidden = true; t.dirty = true; return; }
    bar.material.color.copy(bar.userData.colour).offsetHSL(0, 0, 0.18);
    const d = bar.userData;
    const date = typeof localDate !== 'undefined' ? localDate(new Date(d.date + 'T12:00:00Z'), { day: 'numeric', month: 'long', year: 'numeric' }) : new Date(d.date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const ne = typeof LANG_NE !== 'undefined' && LANG_NE;
    const flow = `${Math.round(d.max).toLocaleString('en-GB')} m³/s`;
    t.tip.innerHTML = `<strong>${d.river}, ${d.year}</strong><br>${ne ? `${date} मा ${flow}` : `${flow} on ${date}`}<br>` +
      (d.isRecord ? (ne ? 'सन् १९९७ यताको रेकर्ड वर्ष।' : 'The record year since 1997.') : (ne ? `रेकर्डको ${Math.round(d.share * 100)}%।` : `${Math.round(d.share * 100)}% of the record.`));
    if (px == null) { // keyboard: place the tip above the column
      const p = bar.position.clone(); p.y = bar.scale.y + 0.4; p.project(t.camera);
      px = (p.x + 1) / 2 * t.canvas.clientWidth; py = (1 - p.y) / 2 * t.canvas.clientHeight;
    }
    t.tip.style.left = Math.min(px + 14, t.canvas.clientWidth - 220) + 'px';
    t.tip.style.top = Math.max(py - 70, 6) + 'px';
    t.tip.hidden = false;
    t.wrap.querySelector('.p3-live').textContent = t.tip.textContent;
    t.dirty = true;
  }

  // Columns rise from the floor, left to right, the first time the chart is drawn
  function introGrow() {
    const t = three;
    const targets = t.bars.map(b => b.scale.y);
    t.bars.forEach(b => { b.scale.y = 0.001; });
    const start = performance.now();
    t.growing = true;
    (function step(now) {
      if (!t.visible) { requestAnimationFrame(step); return; }
      let done = true;
      t.bars.forEach((b, i) => {
        const delay = (t.years.indexOf(b.userData.year) / t.years.length) * 700;
        const k = Math.min(1, Math.max(0, (now - start - delay) / 600));
        b.scale.y = Math.max(0.001, targets[i] * (1 - Math.pow(1 - k, 3)));
        if (k < 1) done = false;
      });
      t.dirty = true;
      if (!done) requestAnimationFrame(step); else t.growing = false;
    })(start);
  }

  function loop() {
    requestAnimationFrame(loop);
    const t = three;
    if (!t.visible) return;
    if (t.controls.enableDamping) t.controls.update(); // keeps the glide going after a drag
    if (!t.dirty) return;
    t.dirty = false;
    t.renderer.render(t.scene, t.camera);
    const w = t.canvas.clientWidth, h = t.canvas.clientHeight, v = new THREE.Vector3();
    t.labels.forEach(({ el, pos }) => {
      v.copy(pos).project(t.camera);
      el.style.transform = `translate(${(v.x + 1) / 2 * w}px, ${(1 - v.y) / 2 * h}px) translate(-50%, -50%)`;
      el.style.visibility = v.z < 1 ? 'visible' : 'hidden';
    });
  }

  let pendingFocus = null;
  function focus(river, year) {
    if (!three) { pendingFocus = [river, year]; return; }
    const bar = three.bars.find(b => b.userData.river === river && b.userData.year === year);
    if (bar) highlight(bar);
  }

  return {
    focus,
    /* rivers: [{ name, colour, annual: [{ year, max, date }] }] */
    draw(wrap, rivers) {
      if (!wrap || three) return; // built once; the data covers both rivers already
      try {
        build(wrap, rivers);
        if (pendingFocus) setTimeout(() => focus(...pendingFocus), 1400); // after the columns have grown
      } catch (err) {
        console.warn('3D chart unavailable', err);
        wrap.closest('.card').hidden = true;
      }
    }
  };
})();
