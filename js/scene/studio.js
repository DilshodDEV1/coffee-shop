/* Shared "photo studio": renderer, reflections, lights, shadows and materials. */
window.Studio = (() => {
  /** Reflection map built from glowing softboxes, like a product photo studio. */
  function environment(renderer) {
    const room = new THREE.Scene();
    room.background = new THREE.Color(0x0d0b09);
    const panel = (color, power, w, h, x, y, z) => {
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    panel(0xfff2e0, 5, 4, 7, -7, 3, 3);
    panel(0xffb866, 3, 2, 6, 7, 2, -3);
    panel(0xfff8ef, 2, 8, 3, 0, 8, 0);
    panel(0x8a8178, 1, 12, 4, 0, 0, 9);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const texture = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose();
    return texture;
  }

  /** @param {HTMLCanvasElement} canvas */
  function create(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.environment = environment(renderer);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

    const key = new THREE.DirectionalLight(0xffe8cc, 1.5);
    key.position.set(-4, 7, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 4;
    key.shadow.bias = -0.0008;
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
    const rim = new THREE.DirectionalLight(0xff9d45, 1.1);
    rim.position.set(4, 2.5, -4);
    scene.add(key, rim, new THREE.HemisphereLight(0xfff1e4, 0x1a0d06, 0.25));

    return { renderer, scene, camera };
  }

  /** Invisible table that only shows soft shadows. */
  function shadowFloor(y) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.38 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = y;
    floor.receiveShadow = true;
    return floor;
  }

  /** Enable shadows for every mesh inside an object. */
  function shadows(object) {
    object.traverse((node) => {
      if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
    });
    return object;
  }

  /** @returns materials; create once per renderer */
  function materials() {
    // hex colors are sRGB; lighting math needs linear values
    const make = (options) => {
      const material = new THREE.MeshPhysicalMaterial(options);
      material.color.convertSRGBToLinear();
      return material;
    };
    return {
      porcelain: make({ color: 0xf3eee6, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide, envMapIntensity: 0.8 }),
      gold: make({ color: 0xd8a25a, metalness: 1, roughness: 0.22 }),
      steel: make({ color: 0xd5dcdc, metalness: 1, roughness: 0.2, side: THREE.DoubleSide }),
      black: make({ color: 0x141414, roughness: 0.35, clearcoat: 0.6 }),
      bean: make({ color: 0x3d1d0c, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
      groove: make({ color: 0x120703, roughness: 0.8 }),
      glass: make({ color: 0xeef4f2, roughness: 0.05, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2 })
    };
  }

  return { create, shadowFloor, shadows, materials };
})();
