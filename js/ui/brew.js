/* Scroll-driven 3D story: beans -> grinding -> espresso -> milk. */
window.Brew = (() => {
  function buildStages(mat) {
    const { Parts, Fluids, Studio } = window;
    const tmp = new THREE.Vector3();

    // 1. beans falling into the hopper
    const beansStage = new THREE.Group();
    const grinderA = Studio.shadows(Parts.grinder(mat));
    grinderA.position.y = -0.4;
    const falling = Parts.beans(mat, 70, 0.14);
    beansStage.add(grinderA, ...falling);

    // 2. grinding
    const grindStage = new THREE.Group();
    const grinderB = Studio.shadows(Parts.grinder(mat));
    grinderB.position.y = 0.35;
    const hopperBeans = Parts.beans(mat, 40, 0.15);
    hopperBeans.forEach((bean, i) => {
      const a = i * 2.399, r = 0.15 + (i % 5) * 0.1;
      bean.position.set(Math.cos(a) * r, 0.75 + (i % 4) * 0.13, Math.sin(a) * r);
      bean.rotation.set(i, i * 2, i * 3);
    });
    const powder = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.022, 0),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(0x5a2d16).convertSRGBToLinear(), roughness: 0.9 }), 500);
    powder.frustumCulled = false;
    const heap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.7, 64),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(0x4a2410).convertSRGBToLinear(), roughness: 1 }));
    heap.receiveShadow = true;
    grindStage.add(grinderB, powder, heap, ...hopperBeans);

    // 3. espresso extraction
    const shotStage = new THREE.Group();
    const filter = Studio.shadows(Parts.portafilter(mat));
    filter.position.y = 2;
    const shotCup = Studio.shadows(Parts.cup(mat));
    shotCup.scale.setScalar(0.75);
    shotCup.position.y = -0.7;
    const shotSurface = Fluids.surface();
    shotCup.add(shotSurface);
    const shots = [-0.16, 0.16].map((x) => {
      const s = Fluids.stream("#5a260b", 0.035);
      s.material.uniforms.uA.value.set(x, 1.36, 0);
      return s;
    });
    shotStage.add(filter, shotCup, ...shots);

    // 4. milk and latte art
    const milkStage = new THREE.Group();
    const milkCup = Studio.shadows(Parts.cup(mat));
    milkCup.position.y = -0.35;
    const milkSurface = Fluids.surface();
    milkCup.add(milkSurface);
    const pitcher = Studio.shadows(Parts.pitcher(mat));
    const milk = Fluids.stream("#f3e6d2", 0.06);
    milkStage.add(milkCup, pitcher, milk);

    const dummy = new THREE.Object3D();
    const updates = [
      (p, t) => {
        falling.forEach((bean, i) => {
          const life = (t * 0.45 + i * 0.137) % 1;
          const a = i * 2.399;
          const r = (0.15 + (i % 7) * 0.09) * (1 - life * 0.7);
          bean.position.set(Math.cos(a) * r, 3.2 - life * life * 2.6, Math.sin(a) * r);
          bean.rotation.set(t * 2 + i, t + i * 2, i);
        });
      },
      (p, t) => {
        grinderB.position.x = Math.sin(t * 55) * 0.012;
        for (let i = 0; i < powder.count; i++) {
          const life = (t * 0.9 + i * 0.618) % 1;
          const a = i * 2.399, r = 0.05 + ((i * 7) % 13) * 0.012;
          dummy.position.set(Math.cos(a) * r, -0.5 - life * life * (1.35 - 0.7 * p), Math.sin(a) * r);
          dummy.updateMatrix();
          powder.setMatrixAt(i, dummy.matrix);
        }
        powder.instanceMatrix.needsUpdate = true;
        const grow = 0.15 + p * 0.85;
        heap.scale.set(grow, grow, grow);
        heap.position.y = -2 + 0.35 * grow;
      },
      (p, t) => {
        const y = -0.8 + p * 1.3;
        shotSurface.position.y = y;
        shotSurface.scale.setScalar(Parts.innerRadius(y) - 0.015);
        shotSurface.material.uniforms.uTime.value = t;
        shotSurface.material.uniforms.uRipple.value = p < 1 ? 1 : 0;
        shots.forEach((s, i) => {
          s.visible = p < 1;
          s.material.uniforms.uB.value.set(i ? 0.1 : -0.1, -0.7 + y * 0.75, 0);
          s.material.uniforms.uTime.value = t + i;
        });
      },
      (p, t) => {
        const y = 0.2 + p * 0.62;
        milkSurface.position.y = y;
        milkSurface.scale.setScalar(Parts.innerRadius(y) - 0.015);
        milkSurface.material.uniforms.uTime.value = t;
        milkSurface.material.uniforms.uArt.value = p;
        milkSurface.material.uniforms.uRipple.value = p < 1 ? 1 : 0;
        const done = Math.max(0, (p - 0.85) / 0.15);
        pitcher.position.set(-1.6 - done, 1.95 + done, 0);
        pitcher.rotation.z = -0.95 * (1 - done);
        pitcher.updateMatrix();
        tmp.copy(pitcher.userData.spout).applyMatrix4(pitcher.matrix);
        milk.visible = p < 0.85;
        milk.material.uniforms.uA.value.copy(tmp);
        milk.material.uniforms.uB.value.set(0, y - 0.35, 0);
        milk.material.uniforms.uTime.value = t;
      }
    ];

    return [beansStage, grindStage, shotStage, milkStage].map((group, i) => ({ group, update: updates[i] }));
  }

  /** @param {HTMLCanvasElement} canvas @param {NodeListOf<HTMLElement>} steps */
  function start(canvas, steps) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { renderer, scene, camera } = window.Studio.create(canvas);
    const stages = buildStages(window.Studio.materials());
    stages.forEach((s) => scene.add(s.group));
    scene.add(window.Studio.shadowFloor(-2.05));
    let visible = false, distance = 11;

    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      distance = Math.max(10.5, 8.5 / camera.aspect);
      camera.updateProjectionMatrix();
    }

    /** Active step and progress (0..1) from scroll position. */
    function progress() {
      const line = window.innerHeight * (window.innerWidth <= 860 ? 0.4 : 0.65);
      let index = 0;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) index = i; });
      const rect = steps[index].getBoundingClientRect();
      return { index, p: Math.max(0, Math.min(1, (line - rect.top) / (rect.height * 0.7))) };
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) return;
      const t = calm ? 0 : now / 1000;
      const { index, p } = progress();
      steps.forEach((s, i) => s.classList.toggle("active", i === index));
      stages.forEach((s, i) => { s.group.visible = i === index; });
      stages[index].update(p, t);
      const orbit = Math.sin(t * 0.2) * 0.18;
      camera.position.set(Math.sin(orbit) * distance, 4.4, Math.cos(orbit) * distance);
      camera.lookAt(0, 0.3, 0);
      renderer.render(scene, camera);
    }

    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas.closest("section"));
    resize();
    requestAnimationFrame(frame);
  }

  function init(canvas, steps) {
    try {
      if (!window.THREE) throw new Error("three.js did not load");
      start(canvas, steps);
    } catch (error) {
      console.error("Brew animation failed:", error);
      steps.forEach((s) => s.classList.add("active"));
    }
  }

  return { init };
})();
