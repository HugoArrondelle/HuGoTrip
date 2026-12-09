import { makeExample } from "./model";
export type Destination = {
  name: string;
  label: string;
  lat: number;
  lon: number;
};
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const thai = [
  ...new Map(
    makeExample().steps.map((s) => [
      s.name,
      { name: s.name, label: `${s.name}, Thaïlande`, lat: s.lat!, lon: s.lon! },
    ]),
  ).values(),
];
const cities: [string, string, number, number][] = [
  ["Lisbonne", "Portugal", 38.7223, -9.1393],
  ["Paris", "France", 48.8566, 2.3522],
  ["Rome", "Italie", 41.9028, 12.4964],
  ["Londres", "Royaume-Uni", 51.5074, -0.1278],
  ["Tokyo", "Japon", 35.6762, 139.6503],
  ["Barcelone", "Espagne", 41.3874, 2.1686],
  ["Bali", "Indonésie", -8.4095, 115.1889],
];
const offline = [
  ...thai,
  ...cities.map(([name, country, lat, lon]) => ({
    name,
    label: `${name}, ${country}`,
    lat,
    lon,
  })),
];
export function localDestinations(query: string) {
  const q = normalize(query);
  return q.length < 2
    ? []
    : offline.filter((d) => normalize(d.name).includes(q));
}
export function exactDestination(query: string) {
  return offline.find((d) => normalize(d.name) === normalize(query));
}
export function parseDestinations(value: unknown): Destination[] {
  const features = (value as { features?: unknown[] })?.features;
  if (!Array.isArray(features)) return [];
  return features.slice(0, 8).flatMap((f: any) => {
    const [lon, lat] = f?.geometry?.coordinates ?? [];
    const p = f?.properties;
    if (
      typeof p?.name !== "string" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    )
      return [];
    const name = p.name.slice(0, 120),
      label = [name, p.state, p.country]
        .filter((v) => typeof v === "string")
        .join(", ")
        .slice(0, 250);
    return [{ name, label, lat, lon }];
  });
}
export async function searchDestinations(
  query: string,
): Promise<Destination[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(query.trim())}&limit=6&lang=fr`,
      { signal: controller.signal },
    );
    if (!response.ok) throw new Error("Recherche indisponible");
    return parseDestinations(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}
