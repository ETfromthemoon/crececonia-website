export const FULL_COLLECTION = {
  id: "coleccion-full-diciembre-2026",
  title: "Colección Full Crece con IA",
  path: "/ebooks/coleccion-full",
  price: 49_990,
  startsAt: "2026-12-01T00:00:00-03:00",
  endsAt: "2026-12-07T00:00:00-03:00",
  deadline: "domingo 6 de diciembre a las 23:59, hora de Chile",
  resources: [
    "ebook:de-cero-a-claude-en-una-semana",
    "ebook:claude-nivel-experto",
    "ebook:agentes-de-ia",
    "ebook:creacion-de-webs-con-ia",
    "ebook:creacion-de-webs-con-ia-parte-2",
    "ebook:creacion-de-webs-con-ia-parte-3",
    "ebook:creacion-de-webs-con-ia-parte-4",
  ],
} as const;

export function isFullCollectionOpen(now = Date.now()) {
  return now >= Date.parse(FULL_COLLECTION.startsAt) && now < Date.parse(FULL_COLLECTION.endsAt);
}

export function isFullCollection(resources: readonly string[]) {
  const selected = new Set(resources);
  return resources.length === FULL_COLLECTION.resources.length &&
    FULL_COLLECTION.resources.every((resource) => selected.has(resource));
}

export function formatCollectionPrice(amount: number) {
  return "$" + amount.toLocaleString("es-CL");
}
