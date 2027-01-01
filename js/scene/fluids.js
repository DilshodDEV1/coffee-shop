/* Liquids and vapour written as GLSL shaders: surface, pouring stream, splashes, steam. */
window.Fluids = (() => {
  const NOISE = `
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
    }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  `;

  /** Crema surface with ripples and latte art that appears while milk pours. */
  function surface() {
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uArt: { value: 0 }, uRipple: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `
        uniform float uTime, uArt, uRipple; varying vec2 vUv; ${NOISE}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          p += uRipple * 0.025 * sin(r * 30.0 - uTime * 14.0) * p / max(r, 0.05);
          vec2 warp = vec2(fbm(p * 2.5 + uTime * 0.05), fbm(p * 2.5 - uTime * 0.04)) - 0.5;
          float n = fbm(p * 5.0 + warp * 3.0);
          vec3 col = mix(vec3(0.26, 0.11, 0.035), vec3(0.72, 0.43, 0.19), smoothstep(0.25, 0.72, n));
          col = mix(col, vec3(0.2, 0.08, 0.025), smoothstep(0.62, 0.98, r));
          col += 0.14 * step(0.8, noise(p * 70.0)) * smoothstep(0.55, 0.95, r);
          if (uArt > 0.01) {
            vec2 h = (p + warp * 0.12) / (0.62 * uArt);
            h.y = h.y * 1.1 - 0.12;
            float a = h.x * h.x + h.y * h.y - 1.0;
            float f = a * a * a - h.x * h.x * h.y * h.y * h.y;
            float inside = 1.0 - smoothstep(-0.03, 0.05, f);
            float rings = 0.5 + 0.5 * sin(length(h - vec2(0.0, 0.9)) * 17.0);
            vec3 milk = mix(vec3(0.97, 0.9, 0.78), vec3(0.8, 0.58, 0.36), rings * 0.55 * smoothstep(0.3, 1.0, length(h)));
            col = mix(col, milk, inside);
          }
          col += vec3(1.0, 0.85, 0.65) * 0.22 * exp(-8.0 * length(p - vec2(-0.45, 0.35)));
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 96), material);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  /** Liquid stream from point A to point B with wobble and gloss. */
  function stream(color, radius) {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() },
        uRadius: { value: radius }, uColor: { value: new THREE.Color(color) }
      },
      vertexShader: `
        uniform float uTime, uRadius; uniform vec3 uA, uB; varying vec3 vN;
        void main(){
          float t = position.y + 0.5;               // 0 = impact, 1 = source
          vec3 c = vec3(mix(uB.x, uA.x, t * t), mix(uB.y, uA.y, t), mix(uB.z, uA.z, t * t));
          float w = 1.0 + 0.18 * sin(t * 26.0 + uTime * 22.0) * (1.0 - t);
          c.x += sin(t * 14.0 + uTime * 11.0) * 0.012 * (1.0 - t);
          vec3 p = c + vec3(position.x, 0.0, position.z) * uRadius * w * mix(0.65, 1.15, t);
          vN = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uColor; varying vec3 vN;
        void main(){
          float edge = 1.0 - abs(vN.z);
          float gloss = pow(max(dot(vN, normalize(vec3(-0.5, 0.35, 0.8))), 0.0), 30.0);
          gl_FragColor = vec4(uColor * (0.75 + 0.5 * edge) + gloss * 0.8, 1.0);
        }`
    });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 48, true), material);
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Small droplets bouncing around the impact point. */
  function splash(color, count) {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025, 8, 8),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.2 }), count);
    mesh.frustumCulled = false;
    const dummy = new THREE.Object3D();
    mesh.userData.update = (time, center, active) => {
      mesh.visible = active;
      for (let i = 0; i < count; i++) {
        const p = (time * 2.2 + i * 0.618) % 1;
        const a = i * 2.399;
        dummy.position.set(center.x + Math.cos(a) * p * 0.4, center.y + p * (1 - p) * (0.5 + (i % 4) * 0.15), center.z + Math.sin(a) * p * 0.4);
        dummy.scale.setScalar(1 - p);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    return mesh;
  }

  /** Soft noise-based steam made of camera-facing layers. */
  function steam(count) {
    const group = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const material = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uTime: { value: 0 }, uSeed: { value: i * 7.31 }, uPower: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `
          uniform float uTime, uSeed, uPower; varying vec2 vUv; ${NOISE}
          void main(){
            vec2 p = vUv;
            p.x += (fbm(vec2(p.y * 3.0 - uTime * 0.5, uSeed)) - 0.5) * 0.55 * p.y;
            float wisp = fbm(vec2(p.x * 5.0 + uSeed, p.y * 3.0 - uTime * 0.65));
            float mask = smoothstep(0.34, 0.0, abs(p.x - 0.5)) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
            gl_FragColor = vec4(vec3(0.93, 0.96, 0.95), smoothstep(0.38, 0.8, wisp) * mask * uPower * 0.5);
          }`
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), material);
      plane.position.set((i - (count - 1) / 2) * 0.28, 1.25, (i % 2) * 0.2 - 0.1);
      group.add(plane);
    }
    group.userData.update = (time, power, camera) => {
      group.children.forEach((plane) => {
        plane.quaternion.copy(camera.quaternion);
        plane.material.uniforms.uTime.value = time;
        plane.material.uniforms.uPower.value = power;
      });
    };
    return group;
  }

  return { surface, stream, splash, steam };
})();
