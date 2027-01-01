/* Scroll-driven 2D canvas: beans -> grinding -> espresso -> milk. */
window.Brew = (() => {
  const W = 600, H = 600;

  function cup(g, level, heart) {
    g.fillStyle = "#f4efe6";
    g.beginPath();
    g.moveTo(190, 390); g.lineTo(410, 390); g.quadraticCurveTo(400, 520, 300, 520); g.quadraticCurveTo(200, 520, 190, 390);
    g.fill();
    g.strokeStyle = "#f4efe6"; g.lineWidth = 16;
    g.beginPath(); g.arc(412, 435, 34, -1.4, 1.7); g.stroke();
    g.fillStyle = "#1a0b06";
    g.beginPath(); g.ellipse(300, 390, 108, 24, 0, 0, 7); g.fill();
    if (level > 0) {
      g.fillStyle = "#9b5b2c";
      g.beginPath(); g.ellipse(300, 398 - level * 8, 60 + level * 45, 8 + level * 13, 0, 0, 7); g.fill();
    }
    if (heart > 0) {
      g.save(); g.translate(300, 390); g.scale(heart, heart * 0.35);
      g.fillStyle = "#fbeed6";
      g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-80, -10, -45, -70, 0, -30); g.bezierCurveTo(45, -70, 80, -10, 0, 40);
      g.fill(); g.restore();
    }
  }

  function bean(g, x, y, angle) {
    g.save(); g.translate(x, y); g.rotate(angle);
    g.fillStyle = "#7a4324";
    g.beginPath(); g.ellipse(0, 0, 13, 19, 0, 0, 7); g.fill();
    g.strokeStyle = "#2a140d"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -16); g.bezierCurveTo(8, -5, -8, 5, 0, 16); g.stroke();
    g.restore();
  }

  function grinder(g, shake) {
    g.save(); g.translate(shake, 0);
    g.fillStyle = "#e3a45a";
    g.beginPath(); g.moveTo(180, 150); g.lineTo(420, 150); g.lineTo(350, 270); g.lineTo(250, 270); g.fill();
    g.fillStyle = "#c2344d"; g.fillRect(230, 270, 140, 80);
    g.restore();
  }

  const scenes = [
    (g, p, t) => {
      for (let i = 0; i < 14; i++) {
        const y = ((t * 110 + i * 53) % 260) - 40;
        bean(g, 240 + ((i * 47) % 120), y, t * 2 + i);
      }
      grinder(g, 0); cup(g, 0, 0);
    },
    (g, p, t) => {
      grinder(g, Math.sin(t * 60) * 4);
      g.fillStyle = "#8a5232";
      for (let i = 0; i < 90; i++) {
        const y = 350 + ((t * 200 + i * 17) % 110);
        g.fillRect(270 + ((i * 31) % 60), y, 4, 4);
      }
      g.beginPath(); g.moveTo(240, 480); g.quadraticCurveTo(300, 480 - 90 * p, 360, 480); g.fill();
      g.fillStyle = "#e3a45a"; g.fillRect(225, 478, 150, 16);
    },
    (g, p, t) => {
      g.fillStyle = "#b9c6c2"; g.fillRect(170, 130, 260, 90);
      g.fillStyle = "#e3a45a"; g.fillRect(240, 220, 120, 45);
      g.strokeStyle = "#7a4324"; g.lineWidth = 7; g.lineCap = "round";
      [278, 322].forEach((x) => {
        g.beginPath(); g.moveTo(x, 270);
        g.quadraticCurveTo(x + Math.sin(t * 9 + x) * 3, 330, x, 385); g.stroke();
      });
      cup(g, p, 0);
    },
    (g, p, t) => {
      g.save(); g.translate(410, 200); g.rotate(-0.65);
      g.fillStyle = "#b9c6c2"; g.fillRect(-55, -70, 110, 140);
      g.restore();
      cup(g, 1, Math.min(1, p * 1.3));
      if (p < 0.8) {
        g.strokeStyle = "#fbeed6"; g.lineWidth = 10 + Math.sin(t * 20) * 2; g.lineCap = "round";
        g.beginPath(); g.moveTo(345, 190); g.quadraticCurveTo(300, 220, 300, 380); g.stroke();
      }
    }
  ];

  /** @param {HTMLCanvasElement} canvas @param {NodeListOf<HTMLElement>} steps */
  function init(canvas, steps) {
    const g = canvas.getContext("2d");
    if (!g) { console.error("2D canvas is not supported"); return; }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
    }

    /** Active step and progress (0..1) from scroll position. */
    function progress() {
      const line = window.innerHeight * (window.innerWidth <= 860 ? 0.4 : 0.65);
      let index = 0;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) index = i; });
      const rect = steps[index].getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (line - rect.top) / (rect.height * 0.7)));
      return { index, p };
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) return;
      const { index, p } = progress();
      steps.forEach((s, i) => s.classList.toggle("active", i === index));
      const scale = Math.min(canvas.width / W, canvas.height / H);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
      scenes[index](g, p, calm ? 0 : now / 1000);
    }

    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas.closest("section"));
    resize();
    requestAnimationFrame(frame);
  }

  return { init };
})();
