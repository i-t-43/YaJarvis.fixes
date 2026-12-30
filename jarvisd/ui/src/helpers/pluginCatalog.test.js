// node --test jarvisd/ui/src/helpers/pluginCatalog.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogHasStars, catalogShows, sortCatalog } from "./pluginCatalog.js";

const plugin = (name, x = {}) => ({ name, x });
const names = (items) => items.map((item) => item.name);
const visible = (items, filter) => sortCatalog(items.filter((item) => catalogShows(item, filter)), filter.sort);

test("звёзды определяются как Number(stars) > 0", () => {
  assert.equal(catalogHasStars(plugin("A", { stars: 5 })), true);
  assert.equal(catalogHasStars(plugin("A", { stars: "3" })), true);
  assert.equal(catalogHasStars(plugin("A", { stars: 0 })), false);
  assert.equal(catalogHasStars(plugin("A", { stars: "0" })), false);
  assert.equal(catalogHasStars(plugin("A", {})), false);
  assert.equal(catalogHasStars(plugin("A")), false);
  assert.equal(catalogHasStars(undefined), false);
});

test("фильтр популярных действует только для «Все категории» + «По популярности»", () => {
  const noStars = plugin("Без звёзд", { stars: 0 });
  const missing = plugin("Без поля", {});
  const starred = plugin("Звёздный", { stars: 4 });
  assert.equal(catalogShows(noStars), false);
  assert.equal(catalogShows(noStars, { category: "", sort: "popular" }), false);
  assert.equal(catalogShows(missing, { category: "", sort: "popular" }), false);
  assert.equal(catalogShows(starred, { category: "", sort: "popular" }), true);
  assert.equal(catalogShows(noStars, { category: "home", sort: "popular" }), true);
  assert.equal(catalogShows(missing, { category: "home", sort: "popular" }), true);
  assert.equal(catalogShows(noStars, { category: "", sort: "installed" }), true);
  assert.equal(catalogShows(missing, { category: "", sort: "fresh" }), true);
  assert.equal(catalogShows(noStars, { category: "", sort: "name" }), true);
});

test("AC-03: «Все категории» + «По популярности» оставляет только плагины со звёздами", () => {
  const items = [
    plugin("Пятёрка", { stars: 5, category: "home" }),
    plugin("Ноль", { stars: 0, category: "home" }),
    plugin("Без поля", { category: "info" }),
    plugin("Тройка", { stars: 3, category: "media" }),
  ];
  assert.deepEqual(names(visible(items, { category: "", sort: "popular" })), ["Пятёрка", "Тройка"]);
});

test("AC-04: в категории видны плагины без звёзд, «По установке» — установленные первыми", () => {
  const items = [
    plugin("Пятёрка", { stars: 5, category: "home" }),
    plugin("Ноль", { stars: 0, category: "home" }),
    plugin("Без поля", { category: "home" }),
    plugin("Чужой", { stars: 9, category: "info" }),
  ];
  const home = items.filter((item) => (item.x.category || "other") === "home");
  assert.deepEqual(
    names(visible(home, { category: "home", sort: "popular" })),
    ["Пятёрка", "Без поля", "Ноль"],
  );

  const installed = [
    plugin("Без звёзд установлен", { stars: 0, inst: { id: "a" }, category: "home" }),
    plugin("Звёздный установлен", { stars: 1, inst: { id: "b" }, category: "home" }),
    plugin("Девять", { stars: 9, category: "home" }),
    plugin("Восемь", { stars: 8, category: "home" }),
    plugin("Ноль неустановлен", { stars: 0, category: "home" }),
  ];
  assert.deepEqual(
    names(visible(installed, { category: "home", sort: "installed" })),
    ["Звёздный установлен", "Без звёзд установлен", "Девять", "Восемь", "Ноль неустановлен"],
  );
});

test("AC-05: при «Все категории» и «По названию» видны все плагины", () => {
  const items = [
    plugin("Яблоко", { stars: 0 }),
    plugin("Виноград", {}),
    plugin("Арбуз", { stars: 7 }),
  ];
  assert.deepEqual(
    names(visible(items, { category: "", sort: "name" })),
    ["Арбуз", "Виноград", "Яблоко"],
  );
});

test("AC-06: поиск, источник и тип сочетаются с фильтром популярных", () => {
  const items = [
    plugin("Погода без звёзд", { id: "weather", stars: 0, category: "info", official: false, types: ["tools"] }),
    plugin("Погода со звёздами", { id: "weather", stars: 2, category: "info", official: false, types: ["tools"] }),
    plugin("Погода официальная", { id: "weather", stars: 5, category: "info", official: true, types: ["tools"] }),
    plugin("Игра", { id: "game", stars: 9, category: "fun", official: false, types: ["fun"] }),
  ];
  const matches = (item, { id, official, type }) =>
    (!id || item.x.id === id) &&
    (official === undefined || item.x.official === official) &&
    (!type || item.x.types.includes(type));

  const popular = items.filter((item) =>
    matches(item, { id: "weather", official: false, type: "tools" }) &&
    catalogShows(item, { category: "", sort: "popular" }));
  assert.deepEqual(names(sortCatalog(popular, "popular")), ["Погода со звёздами"]);

  const byCategory = items.filter((item) =>
    matches(item, { id: "weather", type: "tools" }) &&
    catalogShows(item, { category: "info", sort: "popular" }));
  assert.deepEqual(names(sortCatalog(byCategory, "popular")), ["Погода официальная", "Погода со звёздами", "Погода без звёзд"]);
});

test("сортировки popular, fresh, name и неизвестная не мутируют вход", () => {
  const input = [
    plugin("Бета", { stars: 2, updated: "2026-12-01T00:00:00Z" }),
    plugin("Альфа", { stars: 2, updated: "2026-12-02T00:00:00Z" }),
    plugin("Гамма", { updated: "2026-12-02T00:00:00Z" }),
  ];
  const snapshot = [...input];
  assert.deepEqual(names(sortCatalog(input, "popular")), ["Альфа", "Бета", "Гамма"]);
  assert.deepEqual(names(sortCatalog(input, "fresh")), ["Альфа", "Гамма", "Бета"]);
  assert.deepEqual(names(sortCatalog(input, "name")), ["Альфа", "Бета", "Гамма"]);
  assert.deepEqual(names(sortCatalog(input, "unknown")), ["Альфа", "Бета", "Гамма"]);
  assert.deepEqual(input, snapshot);
  assert.deepEqual(sortCatalog([]), []);
});
