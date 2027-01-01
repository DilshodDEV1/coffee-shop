/* Drink list with a layered "anatomy" glass. */
window.Menu = (() => {
  /** @param {typeof window.CONFIG} config */
  function init(config) {
    const list = document.getElementById("drinks");
    const glass = document.getElementById("glass");
    const title = document.getElementById("drinkName");
    const note = document.getElementById("drinkNote");
    const slots = Array.from({ length: Math.max(...config.drinks.map((d) => d.parts.length)) }, () => {
      const el = document.createElement("div");
      el.className = "layer";
      glass.append(el);
      return el;
    });

    function select(drink, button) {
      list.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      title.textContent = drink.name;
      note.textContent = drink.note;
      slots.forEach((slot, i) => {
        const part = drink.parts[i];
        const layer = part ? config.layers[part[0]] : null;
        slot.style.height = part ? `${part[1]}%` : "0";
        slot.textContent = layer ? layer.label : "";
        if (layer) { slot.style.background = layer.color; slot.style.color = layer.text; }
      });
    }

    config.drinks.forEach((drink, i) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "drink";
      [["span", "", drink.name], ["span", "dots", ""], ["span", "price", `${drink.price.toLocaleString("ru-RU")} ${config.currency}`]]
        .forEach(([tag, cls, text]) => {
          const el = document.createElement(tag);
          el.className = cls;
          el.textContent = text;
          button.append(el);
        });
      button.addEventListener("click", () => select(drink, button));
      item.append(button);
      list.append(item);
      if (i === 2) select(drink, button);
    });
  }

  return { init };
})();
