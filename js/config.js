/* Single source of editable content. No secrets here: this file is public. */
window.CONFIG = Object.freeze({
  name: "Crema",
  address: "г. Ангрен, укажите улицу и дом",
  phone: "+998 00 000 00 00",
  telegramUrl: "https://t.me/your_coffee_shop",
  mapUrl: "https://yandex.uz/maps/?text=%D0%90%D0%BD%D0%B3%D1%80%D0%B5%D0%BD",
  timeZone: "Asia/Tashkent",
  openHour: 8,
  closeHour: 22,
  currency: "сум",
  heroVideo: "", // set to "assets/hero.mp4" once the cinematic clip is in assets/
  layers: {
    espresso: { label: "Эспрессо", color: "#3b1b0e", text: "#f1f6f3" },
    water: { label: "Вода", color: "#8a5a3c", text: "#f1f6f3" },
    chocolate: { label: "Шоколад", color: "#5b2a1e", text: "#f1f6f3" },
    milk: { label: "Молоко", color: "#e8d3b4", text: "#2a140d" },
    foam: { label: "Пенка", color: "#fff6e6", text: "#2a140d" }
  },
  // parts: [layer, percent of the glass], listed from bottom to top
  drinks: [
    { name: "Эспрессо", price: 15000, note: "Крепкий и короткий", parts: [["espresso", 30]] },
    { name: "Американо", price: 18000, note: "Мягкий и долгий", parts: [["espresso", 30], ["water", 55]] },
    { name: "Капучино", price: 25000, note: "Поровну кофе, молока и пенки", parts: [["espresso", 30], ["milk", 30], ["foam", 30]] },
    { name: "Латте", price: 28000, note: "Самый молочный", parts: [["espresso", 20], ["milk", 60], ["foam", 12]] },
    { name: "Мокко", price: 30000, note: "Кофе с шоколадом", parts: [["chocolate", 20], ["espresso", 25], ["milk", 35], ["foam", 12]] }
  ]
});
