import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  conflicts,
  dayDiff,
  duplicateTrip,
  emptyItem,
  itemDate,
  LibrarySchema,
  makeExample,
  stepOffset,
  totalNights,
  TripSchema,
} from "../src/model";

test("Thailand sample is 21 nights from 8 to 29 March 2027, without invented reservations", () => {
  const t = makeExample();
  assert.equal(totalNights(t), 21);
  assert.equal(addDays(t.startDate!, 21), "2027-03-29");
  assert.equal(t.steps.length, 9);
  assert.equal(t.items.length, 0);
  assert.ok(TripSchema.safeParse(t).success);
});
test("ordinary activities follow their step when nights change", () => {
  const t = makeExample(),
    i = { ...emptyItem("activity", t.steps[1].id), title: "Temple", day: 1 };
  assert.equal(itemDate(t, i), "2027-03-12");
  t.steps[0].nights += 2;
  assert.equal(itemDate(t, i), "2027-03-14");
});
test("fixed reservations never move and conflicts are detected", () => {
  const t = makeExample(),
    i = {
      ...emptyItem("stay", t.steps[1].id),
      title: "Hôtel",
      fixedDate: "2027-03-11",
      endDate: "2027-03-14",
      booked: true,
    };
  assert.equal(conflicts(t, i), false);
  t.steps[0].nights += 2;
  assert.equal(itemDate(t, i), "2027-03-11");
  assert.equal(conflicts(t, i), true);
});
test("extending checkout beyond the step is a conflict", () => {
  const t = makeExample(),
    i = {
      ...emptyItem("stay", t.steps[0].id),
      title: "Hôtel",
      fixedDate: "2027-03-08",
      endDate: "2027-03-15",
    };
  assert.ok(conflicts(t, i));
});
test("reordering steps recalculates dates without changing fixed dates", () => {
  const t = makeExample(),
    i = { ...emptyItem("activity", t.steps[1].id), title: "Visite" };
  [t.steps[0], t.steps[1]] = [t.steps[1], t.steps[0]];
  assert.equal(itemDate(t, i), "2027-03-08");
});
test("trips without dates retain relative days", () => {
  const t = makeExample();
  delete t.startDate;
  assert.equal(itemDate(t, emptyItem("activity", t.steps[2].id)), undefined);
  assert.equal(stepOffset(t, t.steps[2].id), 6);
});
test("zero-night stopovers and final checkout day are supported", () => {
  const t = makeExample();
  t.steps[0].nights = 0;
  assert.equal(stepOffset(t, t.steps[1].id), 0);
  assert.ok(TripSchema.safeParse(t).success);
});
test("date arithmetic is stable over DST, leap years, month and year boundaries", () => {
  assert.equal(addDays("2027-03-27", 2), "2027-03-29");
  assert.equal(addDays("2028-02-28", 2), "2028-03-01");
  assert.equal(addDays("2027-12-31", 1), "2028-01-01");
  assert.equal(dayDiff("2027-03-08", "2027-03-29"), 21);
});
test("duplicate remaps step/item/document references and shares only retained file bytes", () => {
  const t = makeExample();
  const i = { ...emptyItem("stay", t.steps[0].id), title: "Hôtel" };
  t.items = [i];
  t.documents = [
    {
      id: "doc",
      name: "Hôtel.pdf",
      uri: "file://doc.pdf",
      mime: "application/pdf",
      itemId: i.id,
    },
  ];
  const d = duplicateTrip(t);
  assert.notEqual(d.id, t.id);
  assert.notEqual(d.steps[0].id, t.steps[0].id);
  assert.notEqual(d.items[0].id, i.id);
  assert.equal(d.items[0].stepId, d.steps[0].id);
  assert.equal(d.documents[0].itemId, d.items[0].id);
  assert.equal(d.documents[0].uri, t.documents[0].uri);
  assert.equal(t.items[0].id, i.id);
});
test("invalid dates, duplicate identifiers and dangling steps are rejected", () => {
  const t = makeExample();
  assert.equal(
    TripSchema.safeParse({ ...t, startDate: "2027-02-30" }).success,
    false,
  );
  assert.equal(
    TripSchema.safeParse({ ...t, steps: [t.steps[0], t.steps[0]] }).success,
    false,
  );
  assert.equal(
    TripSchema.safeParse({
      ...t,
      items: [{ ...emptyItem("activity", "missing"), title: "Invalid" }],
    }).success,
    false,
  );
});
test("unknown library versions and negative nights are rejected", () => {
  const t = makeExample();
  t.steps[0].nights = -1;
  assert.equal(TripSchema.safeParse(t).success, false);
  assert.equal(
    LibrarySchema.safeParse({ version: 2, trips: [], theme: "system" }).success,
    false,
  );
});

test("planned nights keep unassigned calendar days visible, including the final day", async () => {
  const { journeyNights, stepForDay } = await import("../src/model");
  const t = makeExample();
  t.steps = t.steps.slice(0, 1);
  t.plannedNights = 21;
  assert.equal(totalNights(t), 3);
  assert.equal(journeyNights(t), 21);
  assert.equal(stepForDay(t, 2)?.name, "Bangkok");
  assert.equal(stepForDay(t, 3), undefined);
  assert.equal(stepForDay(t, 21), undefined);
  t.plannedNights = 3;
  delete t.endDate;
  assert.equal(stepForDay(t, 3)?.name, "Bangkok");
});
test("legacy trips and overplanned trips retain every assigned day", async () => {
  const { journeyNights } = await import("../src/model");
  const t = makeExample();
  delete t.plannedNights;
  delete t.endDate;
  assert.equal(journeyNights(t), 21);
  t.plannedNights = 10;
  assert.equal(journeyNights(t), 21);
  assert.equal(
    TripSchema.safeParse({ ...t, plannedNights: -1 }).success,
    false,
  );
});

test("moving an activity across travel days preserves its original place", async () => {
  const { activitiesForDay, activityDay } = await import("../src/model");
  const t = makeExample();
  const original = {
    ...emptyItem("activity", t.steps[0].id),
    title: "Grand Palais",
    address: "Bangkok",
    lat: 13.75,
    lon: 100.49,
  };
  const moved = { ...original, scheduledDay: 4 };
  t.items = [moved];
  assert.equal(activityDay(t, moved), 4);
  assert.equal(itemDate(t, moved), "2027-03-12");
  assert.deepEqual(activitiesForDay(t, 4), [moved]);
  assert.equal(activitiesForDay(t, 0).length, 0);
  assert.equal(moved.stepId, original.stepId);
  assert.equal(moved.address, original.address);
  assert.equal(moved.lat, original.lat);
  delete t.startDate;
  assert.deepEqual(activitiesForDay(t, 4), [moved]);
});
test("date-based target stays fixed at 19 as assigned nights reach 18, 19, 20", async () => {
  const { expectedNights, plannedEndDate, ensureTripDuration } =
    await import("../src/model");
  const t = makeExample();
  t.endDate = "2027-03-27";
  t.steps = [{ ...t.steps[0], nights: 18 }];
  for (const n of [18, 19, 20]) {
    t.steps[0].nights = n;
    assert.equal(expectedNights(t), 19);
    assert.equal(plannedEndDate(t), "2027-03-27");
  }
  assert.equal(
    TripSchema.safeParse({ ...t, endDate: "2027-03-07" }).success,
    false,
  );
  const legacy = makeExample();
  delete legacy.endDate;
  delete legacy.plannedNights;
  const frozen = ensureTripDuration(legacy);
  frozen.steps = frozen.steps.map((s, i) =>
    i === 0 ? { ...s, nights: 4 } : s,
  );
  assert.equal(expectedNights(frozen), 21);
});
