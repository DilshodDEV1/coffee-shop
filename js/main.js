/* Entry point: binds config to the page and starts modules. */
(() => {
  const config = window.CONFIG;

  function bindContent() {
    const values = { ...config, hoursText: `Каждый день, ${config.openHour}:00–${config.closeHour}:00` };
    document.querySelectorAll("[data-bind]").forEach((el) => { el.textContent = values[el.dataset.bind] ?? ""; });
    document.getElementById("phone").href = `tel:${config.phone.replace(/\s/g, "")}`;
    document.getElementById("telegram").href = config.telegramUrl;
    document.getElementById("map").href = config.mapUrl;
    document.title = `${config.name}: кофейня`;
  }

  function showStatus() {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: config.timeZone }).format(new Date()));
    const open = hour >= config.openHour && hour < config.closeHour;
    document.getElementById("status").textContent = open
      ? `Сейчас открыто, до ${config.closeHour}:00`
      : `Сейчас закрыто, откроемся в ${config.openHour}:00`;
  }

  function startScene() {
    const stage = document.getElementById("stage");
    const repour = document.getElementById("repour");
    const sound = document.getElementById("sound");
    try {
      if (!window.THREE) throw new Error("three.js did not load");
      const scene = window.CoffeeScene.create(document.getElementById("cup"));
      repour.addEventListener("click", () => scene.repour());
      sound.addEventListener("click", () => {
        const on = window.PourSound.toggle();
        sound.setAttribute("aria-pressed", String(on));
        sound.textContent = on ? "Выключить звук" : "Включить звук";
        if (on) scene.repour();
      });
    } catch (error) {
      console.error("3D scene failed:", error);
      stage.classList.add("no-webgl");
      stage.querySelector(".hint").textContent = "3D-чашка не загрузилась: проверьте интернет или обновите браузер.";
      repour.hidden = sound.hidden = true;
    }
  }

  bindContent();
  showStatus();
  setInterval(showStatus, 60000);
  window.Menu.init(config);
  window.Brew.init(document.getElementById("brewCanvas"), document.querySelectorAll(".step"));
  startScene();
  window.HeroVideo.init(config.heroVideo);
})();
