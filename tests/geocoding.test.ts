import { test } from "node:test";
import assert from "node:assert/strict";
import {
  exactDestination,
  localDestinations,
  parseDestinations,
} from "../src/geocoding";
test("offline destinations resolve automatically regardless of accents or spacing", () => {
  assert.equal(exactDestination("BANGKOK")?.lat, 13.7563);
  assert.equal(exactDestination("koh phiphi")?.lon, 98.7784);
  assert.ok(localDestinations("chiang").some((d) => d.name === "Chiang Mai"));
  assert.equal(exactDestination("Un lieu inconnu"), undefined);
});
test("geocoder responses use longitude-latitude order and reject invalid results", () => {
  const r = parseDestinations({
    features: [
      {
        geometry: { coordinates: [2.35, 48.85] },
        properties: { name: "Paris", country: "France" },
      },
      { geometry: { coordinates: [2, 190] }, properties: { name: "Invalid" } },
      { geometry: { coordinates: ["2", 48] }, properties: { name: "Invalid" } },
    ],
  });
  assert.deepEqual(r, [
    { name: "Paris", label: "Paris, France", lat: 48.85, lon: 2.35 },
  ]);
  assert.deepEqual(parseDestinations(null), []);
});
