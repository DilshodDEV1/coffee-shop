/* Procedural 3D objects: cup, milk pitcher, coffee beans, portafilter, grinder. */
window.Parts = (() => {
  /** Smooth lathe body from a [radius, y] profile. */
  function lathe(points, material, segments = 96) {
    const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
    const profile = curve.getPoints(points.length * 8).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
    return new THREE.Mesh(new THREE.LatheGeometry(profile, segments), material);
  }

  /** Inner radius of the cup at height y. */
  function innerRadius(y) {
    const p = [[-0.87, 0.6], [-0.65, 0.84], [-0.05, 1.0], [0.95, 1.09]];
    for (let i = 1; i < p.length; i++) {
      if (y <= p[i][0]) {
        const t = (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
        return p[i - 1][1] + t * (p[i][1] - p[i - 1][1]);
      }
    }
    return p[p.length - 1][1];
  }

  function cup(mat) {
    const group = new THREE.Group();
    group.add(lathe([[0, -1], [0.66, -1], [0.72, -0.96], [0.98, -0.72], [1.13, -0.1], [1.19, 0.6], [1.21, 0.95], [1.165, 1.01],
      [1.11, 0.96], [1.08, 0.6], [1.0, -0.05], [0.84, -0.65], [0.6, -0.87], [0, -0.88]], mat.porcelain));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.17, 0.018, 12, 128), mat.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.0;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.115, 24, 64, Math.PI * 1.22), mat.porcelain);
    handle.position.set(1.17, 0.12, 0);
    handle.rotation.z = -Math.PI * 0.61;
    const saucer = lathe([[0, -1.1], [0.9, -1.12], [1.3, -1.1], [1.9, -0.95], [1.98, -0.9], [1.9, -0.89], [1.35, -1.01], [0.8, -1.02], [0, -1.02]], mat.porcelain);
    group.add(ring, handle, saucer);
    return group;
  }

  /** Steel milk pitcher with a pulled spout pointing to +x. */
  function pitcher(mat) {
    const group = new THREE.Group();
    const body = lathe([[0, -0.75], [0.5, -0.74], [0.6, -0.55], [0.56, 0], [0.46, 0.45], [0.52, 0.75]], mat.steel, 72);
    const pos = body.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const radius = Math.hypot(x, z);
      if (radius < 0.01 || y < 0.3) continue;
      const front = Math.max(0, x / radius) ** 14;
      const pull = front * ((y - 0.3) / 0.45) * 0.3;
      pos.setXYZ(i, x + pull, y + pull * 0.25, z);
    }
    body.geometry.computeVertexNormals();
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 16, 48, Math.PI * 1.15), mat.steel);
    handle.position.set(-0.52, 0.05, 0);
    handle.rotation.z = Math.PI * 0.43;
    group.add(body, handle);
    group.userData.spout = new THREE.Vector3(0.8, 0.82, 0);
    return group;
  }

  /** Bean with a carved S-shaped groove. */
  function beanGeometry() {
    const geo = new THREE.SphereGeometry(1, 40, 28);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const line = x - Math.sin(y * 2.6) * 0.14;
      const cut = z > 0 ? Math.exp(-(line * line) / 0.012) * (1 - y * y) * 0.38 : 0;
      pos.setXYZ(i, x * 0.72, y, z * 0.5 - cut);
    }
    geo.computeVertexNormals();
    return geo;
  }

  /** @returns {THREE.Mesh[]} beans sharing one geometry */
  function beans(mat, count, size) {
    const geo = beanGeometry();
    return Array.from({ length: count }, () => {
      const bean = new THREE.Mesh(geo, mat.bean);
      bean.scale.setScalar(size * (0.85 + Math.random() * 0.3));
      bean.castShadow = true;
      return bean;
    });
  }

  function portafilter(mat) {
    const group = new THREE.Group();
    const head = lathe([[0, 0.55], [0.85, 0.55], [0.9, 0.3], [0.9, 0.15], [0, 0.15]], mat.steel, 64);
    const basket = lathe([[0, -0.4], [0.35, -0.4], [0.68, -0.22], [0.72, 0.15], [0, 0.15]], mat.steel, 64);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 1.6, 32), mat.black);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(1.5, -0.05, 0);
    group.add(head, basket, handle);
    [-0.16, 0.16].forEach((x) => {
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.28, 24), mat.steel);
      spout.position.set(x, -0.52, 0);
      group.add(spout);
    });
    return group;
  }

  /** Glass hopper on a steel burr grinder. */
  function grinder(mat) {
    const group = new THREE.Group();
    const hopper = lathe([[0.4, 0], [0.5, 0.15], [1.05, 1.15], [1.1, 1.35]], mat.glass, 64);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.16, 64), mat.gold);
    const body = lathe([[0, -0.85], [0.3, -0.85], [0.35, -0.65], [0.62, -0.5], [0.65, -0.08], [0, -0.08]], mat.black, 64);
    group.add(hopper, collar, body);
    return group;
  }

  return { lathe, innerRadius, cup, pitcher, beans, portafilter, grinder };
})();
