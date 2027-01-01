/* 3D hero: porcelain cup, pouring stream, rising liquid, steam, floating beans. */
window.CoffeeScene = (() => {
  const FILL_SECONDS = 4.5;
  const BOTTOM = -0.85, TOP = 0.78;

  /** Soft round texture for steam sprites. */
  function steamTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,255,255,.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  /** Crema surface with a latte-art heart. */
  function cremaTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, "#b9733b");
    grad.addColorStop(1, "#5a2d14");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#f6e3c4";
    g.beginPath();
    g.moveTo(128, 196);
    g.bezierCurveTo(30, 132, 62, 52, 128, 96);
    g.bezierCurveTo(194, 52, 226, 132, 128, 196);
    g.fill();
    return new THREE.CanvasTexture(c);
  }

  /** @param {Array<[number, number]>} points lathe profile as [radius, y] */
  function lathe(points, material) {
    const profile = points.map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.Mesh(new THREE.LatheGeometry(profile, 72), material);
  }

  function buildCup() {
    const group = new THREE.Group();
    const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.22, metalness: 0.05, side: THREE.DoubleSide });
    const accent = new THREE.MeshStandardMaterial({ color: 0xe3a45a, roughness: 0.3, metalness: 0.7 });
    group.add(lathe([[0, -1], [0.7, -1], [0.95, -0.75], [1.12, -0.1], [1.2, 0.95], [1.13, 1], [1.08, 0.95],
      [1.0, -0.05], [0.85, -0.65], [0.62, -0.87], [0, -0.87]], porcelain));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.035, 12, 72), accent);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.975;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.12, 20, 48, Math.PI * 1.25), porcelain);
    handle.position.set(1.18, 0.12, 0);
    handle.rotation.z = -Math.PI * 0.62;
    const saucer = lathe([[0, -1.14], [1.25, -1.12], [1.95, -0.93], [1.93, -0.88], [1.22, -1.02], [0, -1.02]], porcelain);
    group.add(rim, handle, saucer);
    return group;
  }

  /** Inner radius of the cup at height y. */
  function innerRadius(y) {
    const p = [[-0.87, 0.62], [-0.65, 0.85], [-0.05, 1.0], [0.95, 1.08]];
    for (let i = 1; i < p.length; i++) {
      if (y <= p[i][0]) {
        const t = (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
        return p[i - 1][1] + t * (p[i][1] - p[i - 1][1]);
      }
    }
    return p[p.length - 1][1];
  }

  function buildBeans(count) {
    const geo = new THREE.SphereGeometry(0.17, 20, 14);
    const mat = new THREE.MeshStandardMaterial({ color: 0x4a2312, roughness: 0.45 });
    const grooveGeo = new THREE.TorusGeometry(0.17, 0.018, 8, 28);
    const grooveMat = new THREE.MeshStandardMaterial({ color: 0x1c0c05 });
    return Array.from({ length: count }, (_, i) => {
      const bean = new THREE.Group();
      const body = new THREE.Mesh(geo, mat);
      body.scale.set(0.75, 1, 0.55);
      const groove = new THREE.Mesh(grooveGeo, grooveMat);
      groove.rotation.y = Math.PI / 2;
      groove.scale.set(0.55, 1, 1);
      bean.add(body, groove);
      bean.userData = {
        angle: (i / count) * Math.PI * 2, radius: 2.1 + Math.random() * 0.8,
        y: -1 + Math.random() * 3.2, speed: 0.08 + Math.random() * 0.12
      };
      return bean;
    });
  }

  /** @param {HTMLCanvasElement} canvas @returns {{repour: () => void}} */
  function create(canvas) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

    scene.add(new THREE.HemisphereLight(0xeafff9, 0x12302d, 0.75));
    const key = new THREE.DirectionalLight(0xfff1dd, 0.8);
    key.position.set(-3, 5, 4);
    const warm = new THREE.PointLight(0xe3a45a, 0.8, 14);
    warm.position.set(3.5, 0.5, -1.5);
    scene.add(key, warm);

    const world = new THREE.Group();
    const cup = buildCup();
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(1, 64),
      new THREE.MeshStandardMaterial({ map: cremaTexture(), roughness: 0.35 }));
    liquid.rotation.x = -Math.PI / 2;
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 1, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x5a2d14, roughness: 0.2, transparent: true, opacity: 0.95 }));
    cup.add(liquid, stream);

    const smoke = steamTexture();
    const steam = Array.from({ length: 24 }, (_, i) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: smoke, transparent: true, depthWrite: false }));
      sprite.userData.phase = i / 24;
      cup.add(sprite);
      return sprite;
    });
    const beans = buildBeans(16);
    world.add(cup, ...beans);
    scene.add(world);

    let start = performance.now(), yaw = -0.4, drag = null, tiltX = 0, tiltY = 0, visible = true;

    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.set(0, 3.5, Math.max(8.4, 6.6 / camera.aspect));
      camera.lookAt(0, 0.6, 0);
      camera.updateProjectionMatrix();
    }

    canvas.addEventListener("pointerdown", (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointerup", () => { drag = null; });
    canvas.addEventListener("pointercancel", () => { drag = null; });
    window.addEventListener("pointermove", (e) => {
      if (drag !== null) { yaw += (e.clientX - drag) * 0.01; drag = e.clientX; }
      tiltX = e.clientX / window.innerWidth - 0.5;
      tiltY = e.clientY / window.innerHeight - 0.5;
    });
    window.addEventListener("deviceorientation", (e) => {
      if (e.gamma === null || e.beta === null) return;
      tiltX = THREE.MathUtils.clamp(e.gamma / 60, -0.5, 0.5);
      tiltY = THREE.MathUtils.clamp((e.beta - 45) / 90, -0.5, 0.5);
    });
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);

    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) { window.PourSound.update(0, false); return; }
      const t = now / 1000;
      const level = calm ? 1 : Math.min(1, (now - start) / 1000 / FILL_SECONDS);
      const pouring = level < 1;

      const y = BOTTOM + (TOP - BOTTOM) * level;
      liquid.position.y = y;
      liquid.scale.setScalar(innerRadius(y) - 0.02);
      liquid.rotation.z = pouring ? Math.sin(t * 3) * 0.06 : 0;
      stream.visible = pouring;
      const length = 4.2 - y;
      stream.scale.set(1 + Math.sin(t * 30) * 0.12, length, 1);
      stream.position.set(0, y + length / 2, 0);

      steam.forEach((s) => {
        const p = (s.userData.phase + (calm ? 0 : t * 0.12)) % 1;
        s.position.set(Math.sin(p * 7 + s.userData.phase * 20) * 0.35 * p, y + 0.25 + p * 2, Math.cos(p * 5) * 0.2);
        s.scale.setScalar(0.35 + p * 0.9);
        s.material.opacity = Math.sin(p * Math.PI) * 0.4 * level;
      });
      beans.forEach((b) => {
        const d = b.userData;
        const a = d.angle + (calm ? 0 : t * d.speed);
        b.position.set(Math.cos(a) * d.radius, d.y + (calm ? 0 : Math.sin(t + d.angle) * 0.18), Math.sin(a) * d.radius * 0.6 - 0.8);
        b.rotation.set(a * 2, a, d.angle);
      });
      cup.rotation.y = yaw;
      world.rotation.y += (tiltX * 0.35 - world.rotation.y) * 0.05;
      world.rotation.x += (tiltY * 0.15 - world.rotation.x) * 0.05;

      window.PourSound.update(level, pouring);
      renderer.render(scene, camera);
    }

    resize();
    requestAnimationFrame(frame);
    return {
      repour() {
        start = performance.now();
        if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
      }
    };
  }

  return { create };
})();
