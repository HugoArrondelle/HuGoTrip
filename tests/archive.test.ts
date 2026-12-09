import { test } from "node:test";
import assert from "node:assert/strict";
import { strToU8, zipSync } from "fflate";
import { packTrip, unpackTrip } from "../src/archive";
import { makeExample } from "../src/model";

test("a portable trip round-trips with PDF and cover bytes", () => {
  const t = makeExample();
  t.cover = "media/cover.jpg";
  t.documents = [
    {
      id: "doc",
      name: "Hôtel.pdf",
      mime: "application/pdf",
      uri: "media/document-0.pdf",
    },
  ];
  const files = {
    "media/cover.jpg": new Uint8Array([255, 216, 255]),
    "media/document-0.pdf": strToU8("%PDF-1.4 example"),
  };
  const result = unpackTrip(packTrip(t, files));
  assert.deepEqual(result.trip, t);
  assert.deepEqual(
    result.files["media/document-0.pdf"],
    files["media/document-0.pdf"],
  );
});
test("missing files and local device paths are rejected", () => {
  const t = makeExample();
  t.cover = "file:///private/cover.jpg";
  assert.throws(() => unpackTrip(packTrip(t, {})));
  t.cover = "media/missing.jpg";
  assert.throws(() => unpackTrip(packTrip(t, {})));
});
test("unsupported versions, malformed archives and path traversal are rejected", () => {
  assert.throws(() => unpackTrip(new Uint8Array([0, 1, 2])));
  assert.throws(() =>
    unpackTrip(
      zipSync({
        "voyage.json": strToU8(
          JSON.stringify({ version: 2, trip: makeExample() }),
        ),
      }),
    ),
  );
  assert.throws(() => unpackTrip(zipSync({ "../evil": strToU8("bad") })));
});
test("excessive uncompressed data is rejected before extraction", () => {
  const large = new Uint8Array(41 * 1024 * 1024);
  const zip = zipSync({ "media/large.bin": large });
  assert.throws(() => unpackTrip(zip), /volumineuse/);
});
