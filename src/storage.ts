import AsyncStorage from "@react-native-async-storage/async-storage";
import { Library, LibrarySchema } from "./model";
const KEY = "hugotrip.library.v1";
export const initialLibrary: Library = {
  version: 1,
  trips: [],
  theme: "system",
};
export async function loadLibrary(): Promise<{
  library: Library;
  recovered: boolean;
}> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return { library: initialLibrary, recovered: false };
  try {
    return { library: LibrarySchema.parse(JSON.parse(raw)), recovered: false };
  } catch {
    const backup = await AsyncStorage.getItem(`${KEY}.backup`);
    if (backup)
      return {
        library: LibrarySchema.parse(JSON.parse(backup)),
        recovered: true,
      };
    throw new Error("Données locales illisibles. Elles ont été conservées.");
  }
}
let queue = Promise.resolve();
export async function saveLibrary(library: Library) {
  const raw = JSON.stringify(LibrarySchema.parse(library));
  const write = queue
    .catch(() => {})
    .then(async () => {
      const previous = await AsyncStorage.getItem(KEY);
      if (previous) {
        try {
          LibrarySchema.parse(JSON.parse(previous));
          await AsyncStorage.setItem(`${KEY}.backup`, previous);
        } catch {
          /* never replace a good backup with corrupt data */
        }
      }
      await AsyncStorage.setItem(KEY, raw);
    });
  queue = write;
  return write;
}
