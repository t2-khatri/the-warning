/* scene.js: the 3D river valley, built with Three.js r128.
   Water height follows river flow, rain follows rainfall, clouds and rain drift with the wind. */

const WALL_COLOURS = { mountain: '#e9dcc3', lowland: '#d9d2c5' };
const FLOODED_WALL = '#FFFF00'; // risk 'High' yellow from the palette
const SKY = ['#000000', '#333333', '#330000']; // Night river, shifting towards towards red as risk rises

class RiverScene {
  constructor(canvas, onPick) {
    this.onPick = onPick;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
    this.camera.position.set(-62, 40, 72);

    this.controls = new THREE.OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minDistance = 25;
    this.controls.maxDistance = 140;
    this.controls.autoRotate = !this.reduced;
    this.controls.autoRotateSpeed = 0.25;

    // Phones: one finger scrolls the page, two fingers turn and zoom the 3D view (like a map app).
    // Without this, a finger landing on the 3D view could not scroll the page, so people got stuck.
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
    canvas.style.touchAction = 'pan-y';
    const stage = canvas.parentElement;
    stage.addEventListener('touchstart', (e) => { this.controls.enabled = e.touches.length >= 2; }, { capture: true, passive: true });
    const release = (e) => { if (e.touches.length === 0) this.controls.enabled = true; };
    stage.addEventListener('touchend', release, { capture: true, passive: true });
    stage.addEventListener('touchcancel', release, { capture: true, passive: true });

    this.sky = new THREE.Color(SKY[0]);
    this.tmp = new THREE.Color();
    this.scene.background = this.sky;
    this.scene.fog = new THREE.Fog(this.sky, 90, 230);
    this.scene.add(new THREE.HemisphereLight('#eef4f6', '#4a5a3a', 0.75));
    const sun = new THREE.DirectionalLight('#fff4e0', 0.8);
    sun.position.set(-40, 60, 30);
    this.scene.add(sun);

    this.target = { waterY: -0.8, rain: 0, wind: 10, risk: 0 };
    this.waterY = -0.8;
    this.world = null;
    this.houses = [];
    this.clickables = [];
    this.buildRain();
    this.buildClouds();

    // A click (not a drag) picks the gauge or a building.
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    let down = null;
    canvas.addEventListener('pointerdown', e => {
      down = [e.clientX, e.clientY];
      this.controls.autoRotate = false;
    });
    canvas.addEventListener('pointerup', e => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) this.pick(e);
      down = null;
    });

    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this.frame());
    // Stop drawing while the tab is hidden (saves battery), restart when it is visible again.
    document.addEventListener('visibilitychange', () => {
      this.renderer.setAnimationLoop(document.hidden ? null : () => this.frame());
      this.clock.getDelta(); // forget the time spent hidden so nothing jumps
    });
  }

  resize() {
    const el = this.renderer.domElement.parentElement;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 62 : 42; // wider view on phones
    this.camera.updateProjectionMatrix();
  }

  /* Builds terrain, water, buildings and the gauge post. kind is 'mountain' or 'lowland'. */
  setLandscape(kind) {
    if (this.world) {
      this.scene.remove(this.world);
      this.world.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    const mountain = kind === 'mountain';
    const W = 150, D = 100;
    this.kind = kind;
    this.range = mountain ? { low: -0.8, high: 1.9 } : { low: -0.8, high: 1.4 };

    const riverZ = x => Math.sin(x * 0.045) * 7 + Math.sin(x * 0.11 + 1) * 2;
    const noise = (x, z) =>
      Math.sin(x * 0.13 + z * 0.07) * 0.5 + Math.sin(x * 0.31 - z * 0.23) * 0.3 + Math.sin(z * 0.41 + x * 0.05) * 0.2;
    const height = (x, z) => {
      const d = Math.abs(z - riverZ(x));
      if (mountain) {
        if (d < 3) return -1.6 + d * 0.3;                                   // river channel
        if (d < 11) return -0.7 + (d - 3) * 0.2 + noise(x, z) * 0.15;       // narrow valley floor
        const far = z < riverZ(x);                                          // tall peaks behind the valley,
        return 0.9 + Math.pow((d - 11) / 30, 1.5) * (far ? 16 : 4) + noise(x, z) * (far ? 2.5 : 1); // lower hills in front
      }
      if (d < 2.5) return -1.6 + d * 0.35;
      if (d < 16) return -0.72 + (d - 2.5) * 0.12 + noise(x, z) * 0.1;      // wide, flat floodplain
      return 0.9 + Math.pow((d - 16) / 30, 1.4) * 6 + noise(x, z) * 0.6;    // gentle hills
    };

    const world = new THREE.Group();

    // Terrain, coloured by height.
    const geo = new THREE.PlaneGeometry(W, D, 150, 100);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colours = [];
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = height(x, z);
      pos.setY(i, y);
      if (y < -0.5) c.set('#8a7a5c');
      else if (mountain) c.set(y < 3 ? '#7f9a52' : y < 10 ? '#4f6e3e' : y < 18 ? '#8b847a' : '#eef1f2');
      else c.set(y < 1.2 ? '#86a864' : y < 4 ? '#6b8f4e' : '#5a7a44');
      colours.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    geo.computeVertexNormals();
    world.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })));

    // Water: one flat sheet. The terrain hides it until it rises above the ground.
    this.water = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#0000FF', transparent: true, opacity: 0.86, roughness: 0.25, metalness: 0.1 })
    );
    world.add(this.water);

    // Buildings at a spread of heights, so a bigger flood reaches more of them.
    this.houses = [];
    this.clickables = [];
    const wallGeo = new THREE.BoxGeometry(1.8, 1.3, 1.8);
    const roofGeo = new THREE.ConeGeometry(1.5, 1.1, 4);
    for (let i = 0; i < 14; i++) {
      const x = -58 + i * 8.6 + Math.sin(i * 3.1) * 2;
      const side = i % 2 ? 1 : -1;
      const targetBase = -0.55 + (((i * 5) % 14) / 13) * 1.9;
      let d = 3;
      while (d < 40 && height(x, riverZ(x) + side * d) < targetBase) d += 0.25;
      const z = riverZ(x) + side * d;
      const y = height(x, z);

      const walls = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ color: WALL_COLOURS[kind], roughness: 0.9 }));
      walls.position.y = 0.65;
      const roof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: mountain ? '#a3462f' : '#5b5f66', roughness: 0.8 }));
      roof.position.y = 1.85;
      roof.rotation.y = Math.PI / 4;

      const house = new THREE.Group();
      house.add(walls, roof);
      house.position.set(x, y, z);
      house.rotation.y = Math.sin(i) * 0.6;
      house.userData = { type: 'house', baseY: y, walls, flooded: false };
      walls.userData.pickTarget = house;
      roof.userData.pickTarget = house;
      world.add(house);
      this.houses.push(house);
      this.clickables.push(walls, roof);
    }

    // Gauge post with amber and red rings at the warning thresholds.
    const gx = 6, gz = riverZ(gx) + 2.6, gy = height(gx, gz);
    this.gauge = new THREE.Group();
    this.gauge.position.set(gx, 0, gz);
    this.gauge.userData = { type: 'gauge' };
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 6, 12), new THREE.MeshStandardMaterial({ color: '#f4f6f6' }));
    post.position.y = gy + 2.4;
    post.userData.pickTarget = this.gauge;
    this.gauge.add(post);
    this.rings = ['#FFFF00', '#FF0000'].map( // High and Severe, same as the timeline lines
      col => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 24), new THREE.MeshStandardMaterial({ color: col }));
      ring.rotation.x = Math.PI / 2;
      ring.userData.pickTarget = this.gauge;
      this.gauge.add(ring);
      return ring;
    });
    this.clickables.push(post, ...this.rings);
    world.add(this.gauge);

    this.world = world;
    this.scene.add(world);
  }

  // Colours the water with the selected river's palette colour.
  setRiverColour(hex) {
    this.water.material.color.set(hex);
  }

  setThresholds(y95, y99) {
    this.rings[0].position.y = y95;
    this.rings[1].position.y = y99;
  }

  /* Water height for a 0–1 level. The curve keeps ordinary high flows in the channel
     and saves the floodplain for the rarest floods. */
  yFor(level) {
    const eased = level > 0 ? Math.pow(level, 1.4) : level;
    return this.range.low + eased * (this.range.high - this.range.low);
  }

  floodedAt(level) {
    const y = this.yFor(level);
    return this.houses.filter(h => y > h.userData.baseY + 0.25).length;
  }

  /* level: 0–1 water height; risk: 0/1/2; rain in mm; wind in km/h (null if unknown). */
  setState({ level, risk, rain, wind }, instant = false) {
    this.target.waterY = this.yFor(level);
    this.target.rain = rain != null ? rain : Math.max(0, level) * 30;
    this.target.wind = wind != null ? wind : 12;
    this.target.risk = risk;
    if (instant || this.reduced) this.waterY = this.target.waterY;
  }

  buildRain() {
    const N = 3000, p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      p[i * 3] = (Math.random() - 0.5) * 150;
      p[i * 3 + 1] = Math.random() * 50;
      p[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setDrawRange(0, 0);
    this.rain = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dbe6ea', size: 0.28, transparent: true, opacity: 0.75 }));
    this.rainMax = N;
    this.scene.add(this.rain);
  }

  buildClouds() {
    this.clouds = new THREE.Group();
    this.cloudMat = new THREE.MeshStandardMaterial({ color: '#f2f5f6', roughness: 1, transparent: true, opacity: 0.92 });
    const g = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < 9; i++) {
      const cloud = new THREE.Group();
      for (let j = 0; j < 4; j++) {
        const puff = new THREE.Mesh(g, this.cloudMat);
        puff.position.set(j * 2.4 - 3.6, Math.random() * 0.8, Math.random() * 1.5);
        puff.scale.set(2.6, 1.5, 2);
        cloud.add(puff);
      }
      cloud.position.set((Math.random() - 0.5) * 150, 56 + Math.random() * 8, (Math.random() - 0.5) * 80);
      this.clouds.add(cloud);
    }
    this.scene.add(this.clouds);
  }

  pick(e) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.clickables)[0];
    if (hit && this.onPick) this.onPick(hit.object.userData.pickTarget.userData);
  }

  frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    this.controls.update();

    if (this.world) {
      // Water eases towards its target height.
      this.waterY += (this.target.waterY - this.waterY) * Math.min(1, dt * 3);
      this.water.position.y = this.waterY + (this.reduced ? 0 : Math.sin(t * 1.3) * 0.03);

      for (const h of this.houses) {
        const flooded = this.waterY > h.userData.baseY + 0.25;
        if (flooded !== h.userData.flooded) {
          h.userData.flooded = flooded;
          h.userData.walls.material.color.set(flooded ? FLOODED_WALL : WALL_COLOURS[this.kind]);
        }
      }
    }

    // Sky darkens with risk.
    this.sky.lerp(this.tmp.set(SKY[this.target.risk]), Math.min(1, dt * 2));
    this.scene.fog.color.copy(this.sky);

    // Rain: more particles for more rain, slanted by wind.
    const count = Math.round(Math.min(this.rainMax, this.target.rain * 60));
    this.rain.geometry.setDrawRange(0, count);
    if (count && !this.reduced) {
      const p = this.rain.geometry.attributes.position;
      const drift = this.target.wind * 0.15;
      for (let i = 0; i < count; i++) {
        let y = p.getY(i) - dt * 28;
        let x = p.getX(i) + dt * drift;
        if (y < -1) y += 50;
        if (x > 75) x -= 150;
        p.setXY(i, x, y);
      }
      p.needsUpdate = true;
    }

    // Clouds drift with the wind and grey with rain.
    if (!this.reduced) {
      const speed = this.target.wind * 0.08;
      this.clouds.children.forEach(cl => {
        cl.position.x += dt * speed;
        if (cl.position.x > 85) cl.position.x = -85;
      });
    }
    this.cloudMat.color.lerp(this.tmp.set(this.target.rain > 5 ? '#9aa3a8' : '#f2f5f6'), Math.min(1, dt));

    this.renderer.render(this.scene, this.camera);
  }
}
