// Видимость и сортировка каталога плагинов: чистые функции для панели и тестов.
export const catalogHasStars = (plugin) => Number(plugin?.x?.stars) > 0;

// «Все категории» + «По популярности» показывают только плагины со звёздами;
// конкретная категория или другая сортировка — весь доступный список.
export function catalogShows(plugin, { category = "", sort = "popular" } = {}) {
  return Boolean(category) || sort !== "popular" || catalogHasStars(plugin);
}

const starsOf = (plugin) => Number(plugin?.x?.stars) || 0;
const installedRank = (plugin) => Number(Boolean(plugin?.x?.inst));
const nameOf = (plugin) => String(plugin?.name ?? "");
const byName = (a, b) => nameOf(a).localeCompare(nameOf(b), "ru");
const byStars = (a, b) => starsOf(b) - starsOf(a);

const comparators = {
  popular: (a, b) => byStars(a, b) || byName(a, b),
  installed: (a, b) => installedRank(b) - installedRank(a) || byStars(a, b) || byName(a, b),
  fresh: (a, b) => String(b?.x?.updated || "").localeCompare(String(a?.x?.updated || "")) || byName(a, b),
  name: byName,
};

export function sortCatalog(plugins, sort = "popular") {
  const compare = comparators[sort] || byName;
  return [...(plugins || [])].sort(compare);
}
