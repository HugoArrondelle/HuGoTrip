import { z } from "zod";

export const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const coord = {
  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),
};
const text = z.string().max(20000);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) =>
      !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v,
  );
export const StepSchema = z.object({
  id: text,
  name: text.min(1).max(120),
  nights: z.number().int().min(0).max(365),
  ...coord,
});
export const ItemSchema = z.object({
  id: text,
  kind: z.enum(["activity", "stay", "place"]),
  title: text.min(1).max(200),
  stepId: text,
  day: z.number().int().min(0).max(3660),
  scheduledDay: z.number().int().min(0).max(3660).optional(),
  time: text,
  duration: text,
  notes: text,
  address: text,
  link: text,
  price: text,
  reference: text,
  booked: z.boolean(),
  done: z.boolean(),
  favorite: z.boolean(),
  fixedDate: date.optional(),
  endDate: date.optional(),
  ...coord,
});
const localUri = z.string().max(24 * 1024 * 1024);
export const AttachmentSchema = z.object({
  id: text,
  name: text.min(1),
  uri: localUri,
  mime: text,
  itemId: text.optional(),
});
export const TripSchema = z
  .object({
    id: text,
    title: text.min(1),
    startDate: date.optional(),
    endDate: date.optional(),
    plannedNights: z.number().int().min(0).max(3650).optional(),
    cover: localUri.optional(),
    steps: z.array(StepSchema).max(100),
    items: z.array(ItemSchema).max(3000),
    documents: z.array(AttachmentSchema).max(100),
  })
  .superRefine((trip, ctx) => {
    if (trip.endDate && (!trip.startDate || trip.endDate < trip.startDate))
      ctx.addIssue({
        code: "custom",
        message: "La date de retour doit suivre ou égaler la date de départ.",
      });
    if (
      trip.startDate &&
      trip.endDate &&
      dayDiff(trip.startDate, trip.endDate) > 3650
    )
      ctx.addIssue({
        code: "custom",
        message: "Le voyage ne peut pas dépasser 3651 jours.",
      });
    if (
      new Set(trip.steps.map((s) => s.id)).size !== trip.steps.length ||
      new Set(trip.items.map((s) => s.id)).size !== trip.items.length ||
      new Set(trip.documents.map((s) => s.id)).size !== trip.documents.length
    )
      ctx.addIssue({ code: "custom", message: "Identifiants dupliqués." });
    const ids = new Set(trip.steps.map((s) => s.id));
    if (trip.items.some((i) => !ids.has(i.stepId)))
      ctx.addIssue({ code: "custom", message: "Étape introuvable." });
    if (trip.steps.reduce((n, s) => n + s.nights, 0) > 3650)
      ctx.addIssue({ code: "custom", message: "Voyage trop long." });
  });
export const LibrarySchema = z.object({
  version: z.literal(1),
  trips: z.array(TripSchema).max(100),
  theme: z.enum(["system", "light", "dark"]),
  homeView: z.enum(["grid", "list"]).optional(),
});
export type Trip = z.infer<typeof TripSchema>;
export type Step = z.infer<typeof StepSchema>;
export type Item = z.infer<typeof ItemSchema>;
export type Attachment = z.infer<typeof AttachmentSchema>;
export type Library = z.infer<typeof LibrarySchema>;

// UTC date arithmetic avoids daylight-saving and device timezone shifts.
export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function dayDiff(a: string, b: string) {
  return Math.round(
    (Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000,
  );
}
export function formatDate(iso: string, short = false) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", {
    timeZone: "UTC",
    day: "numeric",
    month: short ? "short" : "long",
  });
}
export const totalNights = (t: Trip) =>
  t.steps.reduce((n, s) => n + s.nights, 0);
export function stepOffset(t: Trip, id: string) {
  let n = 0;
  for (const s of t.steps) {
    if (s.id === id) return n;
    n += s.nights;
  }
  return n;
}
export function itemDate(t: Trip, i: Item) {
  return (
    i.fixedDate ??
    (t.startDate ? addDays(t.startDate, activityDay(t, i)) : undefined)
  );
}
export function conflicts(t: Trip, i: Item) {
  if (!t.startDate || !i.fixedDate) return false;
  const s = t.steps.find((s) => s.id === i.stepId);
  if (!s) return true;
  const start = addDays(t.startDate, stepOffset(t, s.id));
  const end = addDays(start, s.nights);
  return (
    i.fixedDate < start ||
    i.fixedDate > end ||
    (i.kind === "stay" && !!i.endDate && i.endDate > end)
  );
}
export function duplicateTrip(t: Trip): Trip {
  const ids = new Map(t.steps.map((s) => [s.id, uid()]));
  const items = new Map(t.items.map((i) => [i.id, uid()]));
  return {
    ...t,
    id: uid(),
    title: `${t.title} · copie`,
    steps: t.steps.map((s) => ({ ...s, id: ids.get(s.id)! })),
    items: t.items.map((i) => ({
      ...i,
      id: items.get(i.id)!,
      stepId: ids.get(i.stepId)!,
    })),
    documents: t.documents.map((d) => ({
      ...d,
      id: uid(),
      itemId: d.itemId ? items.get(d.itemId) : undefined,
    })),
  };
}
export function emptyItem(kind: Item["kind"], stepId: string): Item {
  return {
    id: uid(),
    kind,
    stepId,
    title: "",
    day: 0,
    time: "",
    duration: "",
    notes: "",
    address: "",
    link: "",
    price: "",
    reference: "",
    booked: false,
    done: false,
    favorite: false,
  };
}
export function makeExample(): Trip {
  const places: [string, number, number, number][] = [
    ["Bangkok", 3, 13.7563, 100.5018],
    ["Chiang Mai", 3, 18.7883, 98.9853],
    ["Phuket", 2, 7.8804, 98.3923],
    ["Krabi", 3, 8.0863, 98.9063],
    ["Koh Phi Phi", 2, 7.7407, 98.7784],
    ["Koh Lanta", 2, 7.6244, 99.0792],
    ["Koh Lipe", 2, 6.4877, 99.3048],
    ["Koh Tao", 3, 10.0956, 99.8404],
    ["Bangkok", 1, 13.7563, 100.5018],
  ];
  return {
    id: uid(),
    title: "Trois semaines en Thaïlande",
    startDate: "2027-03-08",
    endDate: "2027-03-29",
    plannedNights: 21,
    steps: places.map(([name, nights, lat, lon]) => ({
      id: uid(),
      name,
      nights,
      lat,
      lon,
    })),
    items: [],
    documents: [],
  };
}

// Older trips keep their step-based duration until an intended duration is supplied.
export const expectedNights = (t: Trip) =>
  t.startDate && t.endDate
    ? dayDiff(t.startDate, t.endDate)
    : (t.plannedNights ?? totalNights(t));
export const plannedEndDate = (t: Trip) =>
  t.startDate
    ? (t.endDate ?? addDays(t.startDate, expectedNights(t)))
    : undefined;
export const activityDay = (t: Trip, i: Item) =>
  i.kind === "activity" && i.scheduledDay !== undefined
    ? i.scheduledDay
    : stepOffset(t, i.stepId) + i.day;
export const journeyNights = (t: Trip) =>
  Math.max(
    totalNights(t),
    expectedNights(t),
    ...t.items
      .filter((i) => i.kind === "activity" && i.scheduledDay !== undefined)
      .map((i) => i.scheduledDay!),
  );
export function stepForDay(t: Trip, day: number): Step | undefined {
  let offset = 0;
  for (const step of t.steps) {
    if (day >= offset && day < offset + step.nights) return step;
    offset += step.nights;
  }
  if (day === offset && day === journeyNights(t)) return t.steps.at(-1);
  return undefined;
}
export function activitiesForDay(t: Trip, day: number) {
  const date = t.startDate ? addDays(t.startDate, day) : undefined;
  return t.items.filter(
    (i) =>
      i.kind === "activity" &&
      (date ? itemDate(t, i) === date : activityDay(t, i) === day),
  );
}
export function staysForDay(t: Trip, day: number) {
  const date = t.startDate ? addDays(t.startDate, day) : undefined;
  return t.items.filter((i) => {
    if (i.kind !== "stay") return false;
    if (date && i.fixedDate)
      return (
        date >= i.fixedDate && date < (i.endDate ?? addDays(i.fixedDate, 1))
      );
    const offset = stepOffset(t, i.stepId);
    return (
      day >= offset + i.day &&
      day < offset + (t.steps.find((s) => s.id === i.stepId)?.nights ?? 0)
    );
  });
}

export function ensureTripDuration(t: Trip): Trip {
  return { ...t, plannedNights: expectedNights(t), endDate: plannedEndDate(t) };
}
