import { Platform } from "react-native";
import * as FS from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Picker from "expo-document-picker";
import { fromByteArray, toByteArray } from "base64-js";
import { Attachment, Trip, uid, duplicateTrip } from "./model";
import { MAX_ARCHIVE, packTrip, unpackTrip } from "./archive";

async function bytesAt(uri: string) {
  if (Platform.OS === "web")
    return new Uint8Array(await (await fetch(uri)).arrayBuffer());
  return toByteArray(
    await FS.readAsStringAsync(uri, { encoding: FS.EncodingType.Base64 }),
  );
}
async function storeBytes(
  bytes: Uint8Array,
  extension: string,
  mime = "application/octet-stream",
) {
  if (Platform.OS === "web")
    return `data:${mime};base64,${fromByteArray(bytes)}`;
  const root = `${FS.documentDirectory}hugotrip/`;
  await FS.makeDirectoryAsync(root, { intermediates: true });
  const uri = `${root}${uid()}.${extension.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "bin"}`;
  await FS.writeAsStringAsync(uri, fromByteArray(bytes), {
    encoding: FS.EncodingType.Base64,
  });
  return uri;
}
export async function keepImage(uri: string) {
  const bytes = await bytesAt(uri);
  if (bytes.length > 15 * 1024 * 1024)
    throw new Error("Choisissez une photo de moins de 15 Mo.");
  return storeBytes(bytes, "jpg", "image/jpeg");
}
export async function pickAttachment(
  itemId?: string,
): Promise<Attachment | undefined> {
  const r = await Picker.getDocumentAsync({
    type: ["application/pdf", "image/*"],
    copyToCacheDirectory: true,
  });
  if (r.canceled) return;
  const a = r.assets[0];
  if ((a.size ?? 0) > 15 * 1024 * 1024)
    throw new Error("Choisissez un document de moins de 15 Mo.");
  const bytes = await bytesAt(a.uri);
  if (bytes.length > 15 * 1024 * 1024)
    throw new Error("Document trop volumineux.");
  return {
    id: uid(),
    name: a.name,
    mime: a.mimeType ?? "application/octet-stream",
    uri: await storeBytes(bytes, a.name.split(".").pop() ?? "bin", a.mimeType),
    itemId,
  };
}
function download(bytes: Uint8Array, name: string, mime: string) {
  const blob = new Blob([new Uint8Array(bytes).buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function showDocument(d: Attachment) {
  if (Platform.OS === "web") {
    download(await bytesAt(d.uri), d.name, d.mime);
    return;
  }
  if (!(await Sharing.isAvailableAsync()))
    throw new Error(
      "Le partage de fichiers est indisponible sur cet appareil.",
    );
  await Sharing.shareAsync(d.uri, { mimeType: d.mime, dialogTitle: d.name });
}
export async function exportTrip(trip: Trip) {
  const portable: Trip = JSON.parse(JSON.stringify(trip));
  const files: Record<string, Uint8Array> = {};
  let total = 0;
  for (let i = 0; i < portable.documents.length; i++) {
    const d = portable.documents[i];
    const key = `media/document-${i}.${
      d.name
        .split(".")
        .pop()
        ?.replace(/[^a-zA-Z0-9]/g, "") || "bin"
    }`;
    const b = await bytesAt(d.uri);
    total += b.length;
    if (total > MAX_ARCHIVE - 1000000)
      throw new Error(
        "Le voyage dépasse 40 Mo. Retirez quelques pièces jointes pour le transférer.",
      );
    files[key] = b;
    d.uri = key;
  }
  if (portable.cover) {
    const key = "media/cover.jpg";
    files[key] = await bytesAt(portable.cover);
    total += files[key].length;
    portable.cover = key;
  }
  if (total > MAX_ARCHIVE - 1000000)
    throw new Error("Le voyage dépasse 40 Mo.");
  const bytes = packTrip(portable, files);
  const name = `${trip.title.replace(/[^a-zA-Z0-9À-ÿ -]/g, "").slice(0, 60) || "Voyage"}.hugotrip.zip`;
  if (Platform.OS === "web") {
    download(bytes, name, "application/zip");
    return;
  }
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("Le partage de fichiers est indisponible.");
  const uri = `${FS.cacheDirectory}${name}`;
  await FS.writeAsStringAsync(uri, fromByteArray(bytes), {
    encoding: FS.EncodingType.Base64,
  });
  await Sharing.shareAsync(uri, {
    mimeType: "application/zip",
    UTI: "public.zip-archive",
    dialogTitle: "Transmettre une copie du voyage",
  });
}
export async function importTrip(): Promise<Trip | undefined> {
  const r = await Picker.getDocumentAsync({
    type:
      Platform.OS === "web"
        ? ["application/zip", "application/x-zip-compressed"]
        : "*/*",
    copyToCacheDirectory: true,
  });
  if (r.canceled) return;
  const a = r.assets[0];
  if ((a.size ?? 0) > MAX_ARCHIVE) throw new Error("Le fichier dépasse 40 Mo.");
  const { trip, files } = unpackTrip(await bytesAt(a.uri));
  for (const d of trip.documents)
    d.uri = await storeBytes(
      files[d.uri],
      d.name.split(".").pop() ?? "bin",
      d.mime,
    );
  if (trip.cover)
    trip.cover = await storeBytes(files[trip.cover], "jpg", "image/jpeg");
  const copy = duplicateTrip(trip);
  copy.title = trip.title;
  return copy;
}
