/* Hero shot: espresso fills the cup, a pitcher pours milk and latte art appears. */
window.CoffeeScene = (() => {
  const BOTTOM = -0.8, HALF = 0.25, TOP = 0.82;
  const ESPRESSO_END = 3.4, MILK_START = 4.0, MILK_END = 8.2, TOTAL = 9.5;

  const ramp = (value, from, to) => {
    const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return t * t * (3 - 2 * t);
  };

  /** @param {HTMLCanvasElement} canvas @returns {{repour: () => void}} */
  function create(canvas) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { renderer, scene, camera } = window.Studio.create(canvas);
    const mat = window.Studio.materials();

    const world = new THREE.Group();
    const cup = window.Studio.shadows(window.Parts.cup(mat));
    const liquid = window.Fluids.surface();
    cup.add(liquid);
    const pitcher = window.Studio.shadows(window.Parts.pitcher(mat));
    pitcher.scale.setScalar(0.85);
    const espresso = window.Fluids.stream("#4a1f0a", 0.055);
    const milk = window.Fluids.stream("#f3e6d2", 0.06);
    const splash = window.Fluids.splash(0xb9763f, 26);
    const steam = window.Fluids.steam(5);
    const beans = window.Parts.beans(mat, 14, 0.17);
    beans.forEach((bean, i) => {
      // resting beans scattered on the table around the saucer
      const a = (i / beans.length) * Math.PI * 2 + Math.random() * 0.4;
      const r = 2.15 + Math.random() * 0.5;
      bean.position.set(Math.cos(a) * r, -1.05, Math.sin(a) * r * 0.75);
      bean.rotation.set(-Math.PI / 2 + Math.random() * 0.3, 0, Math.random() * 6.28);
    });
    world.add(cup, pitcher, espresso, milk, splash, window.Studio.shadowFloor(-1.14), ...beans);
    scene.add(world, steam);

    const impact = new THREE.Vector3(), spout = new THREE.Vector3(), source = new THREE.Vector3(0, 4.6, 0);
    const clock = new THREE.Clock();
    let elapsed = calm ? TOTAL : 0, yaw = -0.45, drag = null, tiltX = 0, tiltY = 0, visible = true, distance = 9;

    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      distance = Math.max(10.4, 9.2 / camera.aspect);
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

    let swayX = 0, swayY = 0;
    function frame() {
      requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.1);
      if (!visible) { window.PourSound.update(0, false); return; }
      const time = clock.elapsedTime;
      elapsed += dt;

      const espressoLevel = ramp(elapsed, 0.3, ESPRESSO_END);
      const milkLevel = ramp(elapsed, MILK_START + 0.5, MILK_END);
      const y = BOTTOM + (HALF - BOTTOM) * espressoLevel + (TOP - HALF) * milkLevel;
      const pouringEspresso = !calm && elapsed > 0.3 && elapsed < ESPRESSO_END;
      const pouringMilk = !calm && elapsed > MILK_START + 0.5 && elapsed < MILK_END;

      liquid.position.y = y;
      liquid.scale.setScalar(window.Parts.innerRadius(y) - 0.015);
      liquid.material.uniforms.uTime.value = time;
      liquid.material.uniforms.uArt.value = ramp(elapsed, MILK_START + 1.4, MILK_END);
      liquid.material.uniforms.uRipple.value = pouringEspresso || pouringMilk ? 1 : 0;

      // pitcher flies in, tilts, pours and leaves
      const enter = ramp(elapsed, MILK_START - 0.6, MILK_START + 0.5);
      const leave = ramp(elapsed, MILK_END, TOTAL);
      const shown = enter * (1 - leave);
      pitcher.visible = shown > 0.001;
      pitcher.position.set(-1.5 - (1 - shown) * 4, 2.35 + (1 - shown) * 1.4, 0);
      pitcher.rotation.z = -0.95 * ramp(elapsed, MILK_START - 0.1, MILK_START + 0.6) * (1 - leave);
      pitcher.updateMatrix();
      spout.copy(pitcher.userData.spout).applyMatrix4(pitcher.matrix);

      cup.rotation.y = yaw;
      swayX += (tiltX - swayX) * 0.04;
      swayY += (tiltY - swayY) * 0.04;
      // slow cinematic dolly and orbit
      const push = 1 - 0.07 * ramp(elapsed, 0, TOTAL);
      const orbit = swayX * 0.45 + (calm ? 0 : Math.sin(time * 0.15) * 0.08);
      camera.position.set(Math.sin(orbit) * distance * push, (5.4 - swayY * 1.2) * push, Math.cos(orbit) * distance * push);
      camera.lookAt(0, 0.6, 0);

      // streams are computed in world space
      impact.set(0, y, 0);
      espresso.visible = pouringEspresso;
      espresso.material.uniforms.uA.value.copy(source);
      espresso.material.uniforms.uB.value.copy(impact);
      espresso.material.uniforms.uTime.value = time;
      milk.visible = pouringMilk;
      milk.material.uniforms.uA.value.copy(spout);
      milk.material.uniforms.uB.value.copy(impact);
      milk.material.uniforms.uTime.value = time;
      splash.userData.update(time, impact, pouringEspresso);

      steam.position.y = y;
      steam.userData.update(time, ramp(elapsed, 1, 5), camera);

      window.PourSound.update((y - BOTTOM) / (TOP - BOTTOM), pouringEspresso || pouringMilk);
      renderer.render(scene, camera);
    }

    resize();
    frame();
    return {
      repour() {
        elapsed = calm ? TOTAL : 0;
        if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
      }
    };
  }

  return { create };
})();
