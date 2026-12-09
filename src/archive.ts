import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { Trip, TripSchema } from "./model";

export const MAX_ARCHIVE = 40 * 1024 * 1024;
export type PortableTrip = { trip: Trip; files: Record<string, Uint8Array> };
export function packTrip(trip: Trip, files: Record<string, Uint8Array>) {
  return zipSync(
    { "voyage.json": strToU8(JSON.stringify({ version: 1, trip })), ...files },
    { level: 1 },
  );
}
export function unpackTrip(bytes: Uint8Array): PortableTrip {
  if (bytes.length > MAX_ARCHIVE)
    throw new Error("Ce fichier dépasse la limite de 40 Mo.");
  let total = 0;
  const files = unzipSync(bytes, {
    filter: (entry) => {
      total += entry.originalSize;
      if (
        total > MAX_ARCHIVE ||
        !/^(voyage\.json|media\/[a-zA-Z0-9._-]+)$/.test(entry.name)
      )
        throw new Error("Archive invalide ou trop volumineuse.");
      return true;
    },
  });
  if (!files["voyage.json"])
    throw new Error("Le fichier ne contient pas de voyage HuGoTrip.");
  const data = JSON.parse(strFromU8(files["voyage.json"]));
  if (data.version !== 1)
    throw new Error("Version de fichier non prise en charge.");
  const trip = TripSchema.parse(data.trip);
  const refs = [
    ...trip.documents.map((d) => d.uri),
    ...(trip.cover ? [trip.cover] : []),
  ];
  for (const ref of refs)
    if (!ref.startsWith("media/") || !files[ref])
      throw new Error("Pièce jointe manquante.");
  return { trip, files };
}
