import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import DraggableFlatList from "react-native-draggable-flatlist";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BedDouble,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  Copy,
  Download,
  Ellipsis,
  FileText,
  GripVertical,
  Heart,
  Map,
  MapPin,
  Moon,
  Navigation,
  Pencil,
  Plus,
  Route,
  Settings2,
  Share2,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  WifiOff,
  X,
  AlertTriangle,
} from "lucide-react-native";
import {
  addDays,
  Attachment,
  conflicts,
  duplicateTrip,
  formatDate,
  Item,
  itemDate,
  Library,
  makeExample,
  Step,
  stepOffset,
  totalNights,
  Trip,
  TripSchema,
} from "./model";
import { initialLibrary, loadLibrary, saveLibrary } from "./storage";
import { exportTrip, importTrip, pickAttachment, showDocument } from "./files";
import { ItemForm, StepForm, TripForm } from "./forms";
import { CoverArt, RouteMap } from "./RouteMap";
import { DocumentViewer } from "./DocumentViewer";
import {
  Button,
  dark,
  Empty,
  IconButton,
  light,
  s,
  Sheet,
  Theme,
  Txt,
  usePalette,
} from "./ui";

type Tab = "route" | "days" | "places" | "documents";
type Editor =
  | { type: "trip"; trip?: Trip }
  | { type: "step"; step?: Step }
  | {
      type: "item";
      item?: Item;
      kind: Item["kind"];
      stepId: string;
      day?: number;
      point?: { lat: number; lon: number };
    }
  | { type: "settings" }
  | { type: "add" };
type Notice = { title: string; message: string; confirm?: () => void };

export default function Main() {
  const [library, setLibrary] = useState<Library>(initialLibrary),
    [loaded, setLoaded] = useState(false),
    [fatal, setFatal] = useState(""),
    [saveStatus, setSaveStatus] = useState(""),
    [saveError, setSaveError] = useState("");
  const [viewingDocument, setViewingDocument] = useState<Attachment>();
  const [tripId, setTripId] = useState<string>(),
    [tab, setTab] = useState<Tab>("route"),
    [editor, setEditor] = useState<Editor>(),
    [notice, setNotice] = useState<Notice>(),
    [busy, setBusy] = useState(false),
    [showMap, setShowMap] = useState(true),
    [pointMode, setPointMode] = useState(false),
    [day, setDay] = useState(0),
    [filter, setFilter] = useState<"all" | "stay" | "favorite">("all");
  const [fontsLoaded, fontError] = useFonts({
    DM: DMSans_400Regular,
    DMM: DMSans_500Medium,
    DMB: DMSans_700Bold,
  });
  const scheme = useColorScheme();
  const palette =
    library.theme === "dark" ||
    (library.theme === "system" && scheme === "dark")
      ? dark
      : light;
  const trip = library.trips.find((t) => t.id === tripId);
  const latest = useRef(library);
  latest.current = library;
  useEffect(() => {
    loadLibrary()
      .then(({ library: lib, recovered }) => {
        setLibrary(lib);
        setLoaded(true);
        if (recovered)
          setNotice({
            title: "Sauvegarde récupérée",
            message:
              "La dernière sauvegarde valide a été récupérée. Vérifiez vos dernières modifications.",
          });
      })
      .catch((e) => setFatal(e.message));
  }, []);
  useEffect(() => {
    if (!loaded) return;
    let active = true;
    setSaveStatus("Enregistrement…");
    saveLibrary(library)
      .then(() => {
        if (active) {
          setSaveStatus("Enregistré sur cet iPhone");
          setSaveError("");
        }
      })
      .catch(() => {
        if (active) {
          setSaveStatus("");
          setSaveError(
            "Enregistrement impossible. Exportez votre voyage et libérez de l’espace, puis réessayez.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [library, loaded]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active" && loaded)
        saveLibrary(latest.current).catch(() => {});
    });
    return () => sub.remove();
  }, [loaded]);
  useEffect(() => {
    if (trip && day > totalNights(trip)) setDay(totalNights(trip));
  }, [trip, day]);
  const notify = (title: string, message: string) =>
    setNotice({ title, message });
  const ask = (title: string, message: string, confirm: () => void) =>
    setNotice({ title, message, confirm });
  const updateTrip = (next: Trip) => {
    const checked = TripSchema.safeParse(next);
    if (!checked.success) {
      notify(
        "Limite du voyage",
        "Vérifiez les données : 100 étapes, 3 000 éléments et 100 documents au maximum par voyage.",
      );
      return;
    }
    setLibrary((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === next.id ? checked.data : t)),
    }));
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      notify(
        "Une petite vérification",
        e instanceof Error ? e.message : "Cette opération n’a pas abouti.",
      );
    } finally {
      setBusy(false);
    }
  };
  const openTrip = (id: string) => {
    setTripId(id);
    setDay(0);
    setTab("route");
    setFilter("all");
    setPointMode(false);
  };
  const addTrip = (t: Trip) => {
    if (library.trips.length >= 100) {
      notify(
        "Votre bibliothèque est pleine",
        "Vous pouvez conserver jusqu’à 100 voyages sur cet appareil.",
      );
      return;
    }
    setLibrary((p) => ({ ...p, trips: [...p.trips, t] }));
    setEditor(undefined);
    openTrip(t.id);
  };
  const importCopy = () =>
    run(async () => {
      const t = await importTrip();
      if (t) {
        addTrip(t);
        notify(
          "Voyage importé",
          "Une nouvelle copie a été ajoutée. Vos autres voyages ont été conservés.",
        );
      }
    });
  const attach = (itemId?: string) => {
    if (!trip) return;
    run(async () => {
      const d = await pickAttachment(itemId);
      if (d) updateTrip({ ...trip, documents: [...trip.documents, d] });
    });
  };
  const addItem = (
    kind: Item["kind"],
    opts?: {
      stepId?: string;
      day?: number;
      point?: { lat: number; lon: number };
    },
  ) => {
    if (!trip) return;
    if (!trip.steps.length) {
      notify(
        "D’abord, une destination",
        "Ajoutez votre première étape avant de créer une activité, un logement ou un lieu.",
      );
      return;
    }
    setEditor({
      type: "item",
      kind,
      stepId: opts?.stepId ?? trip.steps[0].id,
      day: opts?.day,
      point: opts?.point,
    });
  };
  const openLink = (url: string) => {
    if (!/^https?:\/\//i.test(url)) {
      notify(
        "Lien invalide",
        "Utilisez une adresse commençant par https:// ou http://.",
      );
      return;
    }
    run(async () => {
      await Linking.openURL(url);
    });
  };
  const directions = (item: Item) => {
    const target =
      item.lat !== undefined && item.lon !== undefined
        ? `${item.lat},${item.lon}`
        : item.address || item.title;
    openLink(
      `${Platform.OS === "ios" ? "https://maps.apple.com/?q=" : "https://www.google.com/maps/search/?api=1&query="}${encodeURIComponent(target)}`,
    );
  };
  const removeItem = (item: Item) => {
    if (!trip) return;
    ask(
      "Supprimer cet élément ?",
      `« ${item.title} » sera supprimé. Les documents associés resteront dans le voyage.`,
      () => {
        updateTrip({
          ...trip,
          items: trip.items.filter((i) => i.id !== item.id),
          documents: trip.documents.map((d) =>
            d.itemId === item.id ? { ...d, itemId: undefined } : d,
          ),
        });
        setEditor(undefined);
      },
    );
  };
  const moveStep = (from: number, delta: number) => {
    if (!trip) return;
    const steps = [...trip.steps];
    const target = from + delta;
    if (target < 0 || target >= steps.length) return;
    [steps[from], steps[target]] = [steps[target], steps[from]];
    updateTrip({ ...trip, steps });
  };
  const renderItem = (item: Item, drag?: () => void) => (
    <ItemCard
      key={item.id}
      trip={trip!}
      item={item}
      onEdit={() =>
        setEditor({ type: "item", kind: item.kind, item, stepId: item.stepId })
      }
      onDone={() =>
        updateTrip({
          ...trip!,
          items: trip!.items.map((i) =>
            i.id === item.id ? { ...i, done: !i.done } : i,
          ),
        })
      }
      onFavorite={() =>
        updateTrip({
          ...trip!,
          items: trip!.items.map((i) =>
            i.id === item.id ? { ...i, favorite: !i.favorite } : i,
          ),
        })
      }
      onMap={() => directions(item)}
      onLink={() => openLink(item.link)}
      drag={drag}
      onAttach={() => attach(item.id)}
      onDocument={setViewingDocument}
    />
  );

  if (fatal)
    return (
      <SafeAreaProvider>
        <Theme.Provider value={palette}>
          <SafeAreaView
            style={{
              flex: 1,
              backgroundColor: palette.bg,
              padding: 30,
              justifyContent: "center",
              gap: 20,
            }}
          >
            <Txt style={s.h2}>Vos données sont préservées</Txt>
            <Txt>
              {fatal} Aucun voyage n’a été remplacé. Fermez puis rouvrez
              l’application avant de réessayer.
            </Txt>
          </SafeAreaView>
        </Theme.Provider>
      </SafeAreaProvider>
    );
  if (!loaded || (!fontsLoaded && !fontError))
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: light.bg,
          gap: 16,
        }}
      >
        <ActivityIndicator color={light.accent} />
        <Text style={{ color: light.ink }}>
          HuGoTrip · On prépare le départ…
        </Text>
      </View>
    );
  const c = palette;
  const nights = trip ? totalNights(trip) : 0;
  const today = trip?.startDate ? addDays(trip.startDate, day) : undefined;
  const activeStep = trip
    ? ([...trip.steps].reverse().find((st) => stepOffset(trip, st.id) <= day) ??
      trip.steps[0])
    : undefined;
  const dayItems = trip
    ? trip.items.filter(
        (i) =>
          i.kind === "activity" &&
          (today
            ? itemDate(trip, i) === today
            : stepOffset(trip, i.stepId) + i.day === day),
      )
    : [];
  const dayStays = trip
    ? trip.items.filter((i) => {
        if (i.kind !== "stay") return false;
        if (today && i.fixedDate)
          return (
            today >= i.fixedDate &&
            today < (i.endDate ?? addDays(i.fixedDate, 1))
          );
        const offset = stepOffset(trip, i.stepId);
        return (
          day >= offset + i.day &&
          day <
            offset + (trip.steps.find((s) => s.id === i.stepId)?.nights ?? 0)
        );
      })
    : [];
  const warnings = trip
    ? trip.items.filter(
        (i) =>
          conflicts(trip, i) ||
          (!i.fixedDate &&
            i.day > (trip.steps.find((s) => s.id === i.stepId)?.nights ?? 0)),
      )
    : [];
  const reorderActivities = (data: Item[]) => {
    if (!trip) return;
    let cursor = 0;
    updateTrip({
      ...trip,
      items: trip.items.map((i) =>
        dayItems.some((d) => d.id === i.id) ? data[cursor++] : i,
      ),
    });
  };
  const tabInfo: [Tab, any, string][] = [
    ["route", Route, "Itinéraire"],
    ["days", CalendarDays, "Journées"],
    ["places", MapPin, "Lieux"],
    ["documents", FileText, "Documents"],
  ];
  const routeHeader = (
    <View style={{ gap: 20, paddingHorizontal: 22, paddingBottom: 16 }}>
      {showMap && (
        <RouteMap
          trip={trip!}
          selected={activeStep?.id}
          onStep={(id) => {
            setDay(stepOffset(trip!, id));
            setTab("days");
          }}
        />
      )}
      <View style={s.between}>
        <View>
          <Txt style={[s.eyebrow, { color: c.muted }]}>ÉTAPE PAR ÉTAPE</Txt>
          <Txt style={s.h2}>Le fil du voyage</Txt>
        </View>
        <View style={[s.chip, { backgroundColor: c.tint }]}>
          <Txt style={{ color: c.accent, fontFamily: "DMB", fontSize: 12 }}>
            {nights} nuits
          </Txt>
        </View>
      </View>
      {warnings.length > 0 && (
        <Pressable
          onPress={() =>
            setEditor({
              type: "item",
              item: warnings[0],
              kind: warnings[0].kind,
              stepId: warnings[0].stepId,
            })
          }
          style={[
            s.card,
            { backgroundColor: c.card, borderColor: c.coral, padding: 15 },
          ]}
        >
          <View style={s.row}>
            <AlertTriangle size={20} color={c.coral} />
            <Txt style={{ color: c.coral, flex: 1, fontSize: 13 }}>
              {warnings.length} élément{warnings.length > 1 ? "s" : ""} à
              vérifier après un changement de dates. Les réservations n’ont pas
              été déplacées.
            </Txt>
          </View>
        </Pressable>
      )}
      <Txt style={{ fontSize: 12, color: c.muted }}>
        Maintenez la poignée pour déplacer une étape.
      </Txt>
    </View>
  );
  const dayHeader = (
    <View style={{ gap: 18, paddingHorizontal: 22, paddingBottom: 16 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {Array.from({ length: nights + 1 }, (_, n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            onPress={() => setDay(n)}
            style={{
              width: 68,
              paddingVertical: 12,
              borderRadius: 20,
              backgroundColor: day === n ? c.ink : c.card,
              borderWidth: 1,
              borderColor: day === n ? c.ink : c.line,
              alignItems: "center",
              gap: 3,
            }}
          >
            <Txt
              style={{
                fontSize: 10,
                color: day === n ? c.card : c.muted,
                fontFamily: "DMB",
              }}
            >
              {trip?.startDate
                ? new Date(`${addDays(trip.startDate, n)}T12:00:00Z`)
                    .toLocaleDateString("fr-FR", {
                      weekday: "short",
                      timeZone: "UTC",
                    })
                    .toUpperCase()
                : "JOUR"}
            </Txt>
            <Txt
              style={{
                fontSize: 22,
                fontFamily: "DMB",
                color: day === n ? c.card : c.ink,
              }}
            >
              {trip?.startDate
                ? Number(addDays(trip.startDate, n).slice(-2))
                : n + 1}
            </Txt>
          </Pressable>
        ))}
      </ScrollView>
      {showMap && <RouteMap trip={trip!} selected={activeStep?.id} />}
      <View style={s.between}>
        <View>
          <Txt style={[s.eyebrow, { color: c.muted }]}>
            {today ? formatDate(today).toUpperCase() : `JOUR ${day + 1}`}
          </Txt>
          <Txt style={s.h2}>{activeStep?.name ?? "Votre programme"}</Txt>
        </View>
        <IconButton
          icon={Plus}
          label="Ajouter une activité à cette journée"
          onPress={() =>
            addItem("activity", {
              stepId: activeStep?.id,
              day: activeStep ? day - stepOffset(trip!, activeStep.id) : 0,
            })
          }
        />
      </View>
      {dayStays.map((stay) => renderItem(stay))}
      {dayItems.length > 0 && (
        <Txt style={{ fontSize: 12, color: c.muted }}>
          Maintenez une activité pour la réordonner. Modifiez-la pour changer de
          journée.
        </Txt>
      )}
    </View>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <Theme.Provider value={c}>
          <StatusBar style={c === dark ? "light" : "dark"} />
          <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: 760,
                alignSelf: "center",
              }}
            >
              {!trip ? (
                <>
                  <View
                    style={[
                      s.between,
                      {
                        paddingHorizontal: 24,
                        paddingTop: 14,
                        paddingBottom: 12,
                      },
                    ]}
                  >
                    <View style={s.row}>
                      <View
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 14,
                          backgroundColor: c.ink,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Route color={c.bg} size={22} />
                      </View>
                      <Txt
                        style={{
                          fontSize: 22,
                          fontFamily: "DMB",
                          letterSpacing: -1,
                        }}
                      >
                        HuGoTrip<Txt style={{ color: c.accent }}> .</Txt>
                      </Txt>
                    </View>
                    <IconButton
                      icon={Settings2}
                      label="Réglages"
                      onPress={() => setEditor({ type: "settings" })}
                    />
                  </View>
                  <ScrollView contentContainerStyle={s.page}>
                    <View style={{ gap: 9, paddingTop: 14 }}>
                      <Txt style={[s.eyebrow, { color: c.accent }]}>
                        VOTRE PROCHAIN CHAPITRE
                      </Txt>
                      <Txt style={[s.h1, { fontSize: 30, lineHeight: 38 }]}>
                        {"Un voyage à imaginer.\nDes souvenirs à deux."}
                      </Txt>
                      <Txt style={{ color: c.muted, fontSize: 15 }}>
                        {
                          "Les étapes, les journées, les petits détails.\nTout votre voyage, au même endroit."
                        }
                      </Txt>
                    </View>
                    <View
                      style={{
                        borderRadius: 28,
                        overflow: "hidden",
                        height: 218,
                        backgroundColor: c.water,
                      }}
                    >
                      <CoverArt />
                      <View
                        style={{
                          position: "absolute",
                          bottom: 20,
                          left: 22,
                          right: 22,
                        }}
                      >
                        <View style={[s.row, { gap: 6, marginBottom: 6 }]}>
                          <View
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: "#F3E9C9",
                            }}
                          />
                          <Txt
                            style={[
                              s.eyebrow,
                              { color: "#F3E9C9", fontSize: 10 },
                            ]}
                          >
                            MOINS DE DOCUMENTS, PLUS D’HORIZONS
                          </Txt>
                        </View>
                        <Txt
                          style={[
                            s.h2,
                            { color: "#FFFFFF", fontSize: 27, lineHeight: 32 },
                          ]}
                        >
                          Et si on partait ?
                        </Txt>
                      </View>
                    </View>
                    <View style={s.between}>
                      <Txt style={s.h2}>
                        Nos voyages
                        <Txt style={{ color: c.muted, fontSize: 15 }}>
                          {" "}
                          {library.trips.length.toString().padStart(2, "0")}
                        </Txt>
                      </Txt>
                      <IconButton
                        icon={Plus}
                        label="Créer un voyage"
                        onPress={() => setEditor({ type: "trip" })}
                      />
                    </View>
                    {library.trips.map((t) => (
                      <Pressable
                        key={t.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Ouvrir ${t.title}`}
                        onPress={() => openTrip(t.id)}
                        style={({ pressed }) => [
                          s.card,
                          s.shadow,
                          {
                            padding: 0,
                            overflow: "hidden",
                            backgroundColor: c.card,
                            borderColor: c.line,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}
                      >
                        <View style={{ height: 155, backgroundColor: c.water }}>
                          {t.cover ? (
                            <Image
                              source={{ uri: t.cover }}
                              style={{ width: "100%", height: "100%" }}
                            />
                          ) : (
                            <CoverArt />
                          )}
                          <View
                            style={{
                              position: "absolute",
                              top: 14,
                              left: 14,
                              backgroundColor: c.card,
                              borderRadius: 20,
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                            }}
                          >
                            <Txt style={{ fontFamily: "DMB", fontSize: 11 }}>
                              {t.startDate
                                ? new Date(
                                    `${t.startDate}T12:00:00Z`,
                                  ).getUTCFullYear()
                                : "À IMAGINER"}
                            </Txt>
                          </View>
                        </View>
                        <View style={{ padding: 18, gap: 9 }}>
                          <View style={s.between}>
                            <Txt style={[s.h3, { flex: 1 }]}>{t.title}</Txt>
                            <ArrowRight size={20} color={c.accent} />
                          </View>
                          <View style={s.row}>
                            <CalendarDays size={14} color={c.muted} />
                            <Txt
                              style={{ fontSize: 12, color: c.muted, flex: 1 }}
                            >
                              {t.startDate
                                ? `${formatDate(t.startDate, true)} → ${formatDate(addDays(t.startDate, totalNights(t)), true)}`
                                : "Dates à définir"}{" "}
                              · {totalNights(t)} nuits
                            </Txt>
                          </View>
                          <Txt
                            style={{ fontSize: 12, color: c.muted }}
                            numberOfLines={1}
                          >
                            {t.steps.length
                              ? t.steps.map((s) => s.name).join(" → ")
                              : "Une première étape à ajouter"}
                          </Txt>
                        </View>
                      </Pressable>
                    ))}
                    {library.trips.length === 0 && (
                      <View style={{ gap: 12 }}>
                        <Button
                          label="Créer mon premier voyage"
                          icon={Plus}
                          onPress={() => setEditor({ type: "trip" })}
                        />
                        <Button
                          label="Essayer le parcours en Thaïlande"
                          icon={Route}
                          onPress={() => {
                            addTrip(makeExample());
                            notify(
                              "Votre point de départ",
                              "Le parcours du 8 au 29 mars 2027 est prêt. La répartition des 21 nuits est une proposition modifiable ; aucune activité ni réservation n’a été inventée.",
                            );
                          }}
                          subtle
                        />
                      </View>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      onPress={importCopy}
                      style={[
                        s.card,
                        s.row,
                        { backgroundColor: c.soft, borderColor: c.line },
                      ]}
                    >
                      <Download size={22} color={c.accent} />
                      <View style={{ flex: 1 }}>
                        <Txt style={s.label}>Recevoir un voyage</Txt>
                        <Txt style={{ fontSize: 12, color: c.muted }}>
                          Importer une copie transmise par votre moitié
                        </Txt>
                      </View>
                      <ChevronRight size={18} color={c.muted} />
                    </Pressable>
                    <View
                      style={[
                        s.row,
                        { justifyContent: "center", gap: 6, paddingTop: 8 },
                      ]}
                    >
                      <ShieldCheck size={14} color={c.muted} />
                      <Txt style={{ fontSize: 11, color: c.muted }}>
                        Privé, sur votre iPhone. Même hors ligne.
                      </Txt>
                    </View>
                  </ScrollView>
                </>
              ) : (
                <>
                  <View
                    style={[
                      s.row,
                      {
                        paddingHorizontal: 18,
                        paddingTop: 10,
                        paddingBottom: 15,
                        gap: 8,
                      },
                    ]}
                  >
                    <IconButton
                      icon={ArrowLeft}
                      label="Tous nos voyages"
                      onPress={() => {
                        setTripId(undefined);
                        setPointMode(false);
                      }}
                    />
                    <View style={{ flex: 1, gap: 1 }}>
                      <Txt
                        numberOfLines={1}
                        style={{ fontFamily: "DMB", fontSize: 17 }}
                      >
                        {trip.title}
                      </Txt>
                      <Txt style={{ fontSize: 11, color: c.muted }}>
                        {trip.startDate
                          ? `${formatDate(trip.startDate, true)} — ${formatDate(addDays(trip.startDate, nights), true)}`
                          : "Les dates viendront plus tard"}{" "}
                        · {nights} nuits
                      </Txt>
                    </View>
                    <IconButton
                      icon={Map}
                      label={showMap ? "Masquer la carte" : "Afficher la carte"}
                      active={showMap}
                      onPress={() => setShowMap(!showMap)}
                    />
                    <IconButton
                      icon={Ellipsis}
                      label="Options du voyage"
                      onPress={() => setEditor({ type: "settings" })}
                    />
                  </View>
                  <View style={{ paddingHorizontal: 22, paddingBottom: 18 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        backgroundColor: c.soft,
                        borderRadius: 20,
                        padding: 5,
                      }}
                    >
                      {tabInfo.map(([key, Icon, label]) => (
                        <Pressable
                          key={key}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: tab === key }}
                          accessibilityLabel={label}
                          onPress={() => {
                            setTab(key);
                            setPointMode(false);
                          }}
                          style={{
                            flex: 1,
                            alignItems: "center",
                            gap: 5,
                            paddingVertical: 12,
                            borderRadius: 16,
                            backgroundColor:
                              tab === key ? c.card : "transparent",
                            ...(tab === key ? s.shadow : {}),
                          }}
                        >
                          <Icon
                            size={20}
                            color={tab === key ? c.accent : c.muted}
                          />
                          <Txt
                            style={{
                              fontSize: 10,
                              fontFamily: "DMB",
                              color: tab === key ? c.ink : c.muted,
                            }}
                          >
                            {label}
                          </Txt>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                  {tab === "route" && (
                    <DraggableFlatList
                      data={trip.steps}
                      keyExtractor={(st) => st.id}
                      onDragEnd={({ data }) =>
                        updateTrip({ ...trip, steps: data })
                      }
                      containerStyle={{ flex: 1 }}
                      contentContainerStyle={{ paddingBottom: 30 }}
                      ListHeaderComponent={routeHeader}
                      ListEmptyComponent={
                        <View style={{ paddingHorizontal: 22 }}>
                          <Empty
                            icon={Route}
                            title="Quelle sera la première étape ?"
                            description="Une ville, une île ou une escale. Le voyage commence ici."
                          />
                        </View>
                      }
                      ListFooterComponent={
                        <View style={{ paddingHorizontal: 22, marginTop: 16 }}>
                          <Button
                            label="Ajouter une étape"
                            onPress={() => setEditor({ type: "step" })}
                            subtle
                          />
                        </View>
                      }
                      renderItem={({ item: st, drag, isActive, getIndex }) => {
                        const index = getIndex() ?? 0;
                        const offset = stepOffset(trip, st.id);
                        const start = trip.startDate
                          ? addDays(trip.startDate, offset)
                          : undefined;
                        const stays = trip.items.filter(
                          (i) => i.stepId === st.id && i.kind === "stay",
                        );
                        return (
                          <View
                            style={{
                              paddingHorizontal: 22,
                              marginBottom: 12,
                              opacity: isActive ? 0.8 : 1,
                            }}
                          >
                            <View
                              style={[
                                s.card,
                                {
                                  backgroundColor: c.card,
                                  borderColor: isActive ? c.accent : c.line,
                                },
                              ]}
                            >
                              <View
                                style={[s.row, { alignItems: "flex-start" }]}
                              >
                                <View
                                  style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: 15,
                                    backgroundColor: c.tint,
                                    alignItems: "center",
                                    justifyContent: "center",
                                    marginTop: 2,
                                  }}
                                >
                                  <Txt
                                    style={{
                                      color: c.accent,
                                      fontFamily: "DMB",
                                      fontSize: 13,
                                    }}
                                  >
                                    {index + 1}
                                  </Txt>
                                </View>
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={`Modifier l’étape ${st.name}`}
                                  onPress={() =>
                                    setEditor({ type: "step", step: st })
                                  }
                                  style={{ flex: 1, gap: 4 }}
                                >
                                  <Txt style={s.h3}>{st.name}</Txt>
                                  <Txt style={{ fontSize: 12, color: c.muted }}>
                                    {start
                                      ? `${formatDate(start, true)} → ${formatDate(addDays(start, st.nights), true)}`
                                      : `Jour ${offset + 1} → ${offset + st.nights + 1}`}
                                  </Txt>
                                </Pressable>
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={`Déplacer ${st.name}`}
                                  onLongPress={drag}
                                  delayLongPress={180}
                                  style={{ padding: 6 }}
                                >
                                  <GripVertical size={21} color={c.muted} />
                                </Pressable>
                              </View>
                              <View
                                style={[
                                  s.between,
                                  {
                                    marginTop: 15,
                                    paddingTop: 13,
                                    borderTopWidth: 1,
                                    borderColor: c.line,
                                  },
                                ]}
                              >
                                <View style={s.row}>
                                  <BedDouble size={16} color={c.muted} />
                                  <Pressable
                                    onPress={() =>
                                      addItem("stay", { stepId: st.id })
                                    }
                                    accessibilityRole="button"
                                    accessibilityLabel={`Ajouter un logement à ${st.name}`}
                                  >
                                    <Txt
                                      style={{
                                        fontSize: 12,
                                        color: stays.length
                                          ? c.accent
                                          : c.muted,
                                      }}
                                    >
                                      {stays.length
                                        ? `${stays.length} logement${stays.length > 1 ? "s" : ""}`
                                        : "Ajouter un logement"}
                                    </Txt>
                                  </Pressable>
                                </View>
                                <View style={[s.row, { gap: 10 }]}>
                                  <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={`Retirer une nuit à ${st.name}`}
                                    disabled={st.nights === 0}
                                    onPress={() =>
                                      updateTrip({
                                        ...trip,
                                        steps: trip.steps.map((x) =>
                                          x.id === st.id
                                            ? { ...x, nights: x.nights - 1 }
                                            : x,
                                        ),
                                      })
                                    }
                                    style={{
                                      padding: 5,
                                      opacity: st.nights === 0 ? 0.3 : 1,
                                    }}
                                  >
                                    <Txt style={{ fontSize: 22 }}>−</Txt>
                                  </Pressable>
                                  <Txt
                                    style={{ fontSize: 12, fontFamily: "DMB" }}
                                  >
                                    {st.nights}{" "}
                                    {st.nights === 1 ? "nuit" : "nuits"}
                                  </Txt>
                                  <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={`Ajouter une nuit à ${st.name}`}
                                    disabled={st.nights >= 365}
                                    onPress={() =>
                                      updateTrip({
                                        ...trip,
                                        steps: trip.steps.map((x) =>
                                          x.id === st.id
                                            ? { ...x, nights: x.nights + 1 }
                                            : x,
                                        ),
                                      })
                                    }
                                    style={{ padding: 5 }}
                                  >
                                    <Plus size={18} color={c.ink} />
                                  </Pressable>
                                </View>
                              </View>
                              {Platform.OS === "web" && (
                                <View
                                  style={[
                                    s.row,
                                    {
                                      justifyContent: "flex-end",
                                      gap: 5,
                                      marginTop: 6,
                                    },
                                  ]}
                                >
                                  <Pressable
                                    accessibilityLabel={`Monter ${st.name}`}
                                    onPress={() => moveStep(index, -1)}
                                    style={{ padding: 5 }}
                                  >
                                    <ArrowUp size={15} color={c.muted} />
                                  </Pressable>
                                  <Pressable
                                    accessibilityLabel={`Descendre ${st.name}`}
                                    onPress={() => moveStep(index, 1)}
                                    style={{ padding: 5 }}
                                  >
                                    <ArrowDown size={15} color={c.muted} />
                                  </Pressable>
                                </View>
                              )}
                            </View>
                          </View>
                        );
                      }}
                    />
                  )}
                  {tab === "days" && (
                    <DraggableFlatList
                      data={dayItems}
                      keyExtractor={(i) => i.id}
                      onDragEnd={({ data }) => reorderActivities(data)}
                      containerStyle={{ flex: 1 }}
                      contentContainerStyle={{ paddingBottom: 30 }}
                      ListHeaderComponent={dayHeader}
                      ListEmptyComponent={
                        <View style={{ paddingHorizontal: 22 }}>
                          <Empty
                            icon={Sun}
                            title="Une journée à imaginer"
                            description="Ajoutez une visite, une balade ou un moment pour ne rien faire."
                            action={
                              <Button
                                label="Ajouter une activité"
                                onPress={() =>
                                  addItem("activity", {
                                    stepId: activeStep?.id,
                                    day: activeStep
                                      ? day - stepOffset(trip, activeStep.id)
                                      : 0,
                                  })
                                }
                                subtle
                              />
                            }
                          />
                        </View>
                      }
                      renderItem={({ item, drag }) => (
                        <View
                          style={{ paddingHorizontal: 22, paddingBottom: 12 }}
                        >
                          {renderItem(item, drag)}
                        </View>
                      )}
                    />
                  )}
                  {tab === "places" && (
                    <ScrollView contentContainerStyle={s.page}>
                      {(showMap || pointMode) && (
                        <RouteMap
                          trip={trip}
                          onPoint={
                            pointMode
                              ? (lat, lon) => {
                                  setPointMode(false);
                                  addItem("place", { point: { lat, lon } });
                                }
                              : undefined
                          }
                        />
                      )}
                      <View style={s.between}>
                        <View style={{ flex: 1 }}>
                          <Txt style={[s.eyebrow, { color: c.muted }]}>
                            NOS BONNES ADRESSES
                          </Txt>
                          <Txt style={s.h2}>À garder sous la main</Txt>
                        </View>
                        <IconButton
                          icon={Plus}
                          label="Ajouter un lieu"
                          onPress={() => addItem("place")}
                        />
                      </View>
                      <Button
                        label={
                          pointMode
                            ? "Annuler le placement"
                            : "Placer un lieu sur la carte"
                        }
                        icon={pointMode ? X : MapPin}
                        onPress={() => {
                          if (!trip.steps.length) {
                            notify(
                              "Ajoutez une étape",
                              "Le lieu sera associé à une étape du voyage.",
                            );
                            return;
                          }
                          setPointMode(!pointMode);
                          setShowMap(true);
                        }}
                        subtle
                      />
                      {pointMode && (
                        <Txt style={{ color: c.accent, fontSize: 13 }}>
                          Touchez la vue d’ensemble pour choisir un emplacement
                          approximatif. Vous pourrez préciser ses coordonnées.
                        </Txt>
                      )}
                      <View style={[s.row, { flexWrap: "wrap", gap: 8 }]}>
                        {(
                          [
                            ["all", "Tous"],
                            ["stay", "Logements"],
                            ["favorite", "Favoris"],
                          ] as const
                        ).map(([v, label]) => (
                          <Pressable
                            key={v}
                            accessibilityRole="button"
                            onPress={() => setFilter(v)}
                            style={[
                              s.chip,
                              {
                                backgroundColor: filter === v ? c.ink : c.soft,
                              },
                            ]}
                          >
                            <Txt
                              style={{
                                fontSize: 12,
                                fontFamily: "DMB",
                                color: filter === v ? c.card : c.muted,
                              }}
                            >
                              {label}
                            </Txt>
                          </Pressable>
                        ))}
                      </View>
                      {trip.items
                        .filter((i) =>
                          filter === "stay"
                            ? i.kind === "stay"
                            : filter === "favorite"
                              ? i.favorite
                              : i.kind !== "activity",
                        )
                        .map((i) => renderItem(i))}
                      {!trip.items.some((i) =>
                        filter === "stay"
                          ? i.kind === "stay"
                          : filter === "favorite"
                            ? i.favorite
                            : i.kind !== "activity",
                      ) && (
                        <Empty
                          icon={filter === "stay" ? BedDouble : Heart}
                          title={
                            filter === "stay"
                              ? "Votre prochain chez-vous"
                              : "Les bonnes adresses commencent ici"
                          }
                          description="Ajoutez vos propres lieux, liens et notes. Tout reste dans votre voyage."
                          action={
                            <Button
                              label={
                                filter === "stay"
                                  ? "Ajouter un logement"
                                  : "Ajouter un lieu"
                              }
                              onPress={() =>
                                addItem(filter === "stay" ? "stay" : "place")
                              }
                              subtle
                            />
                          }
                        />
                      )}
                    </ScrollView>
                  )}
                  {tab === "documents" && (
                    <ScrollView contentContainerStyle={s.page}>
                      <View style={s.between}>
                        <View>
                          <Txt style={[s.eyebrow, { color: c.muted }]}>
                            TOUT EST LÀ
                          </Txt>
                          <Txt style={s.h2}>Nos documents</Txt>
                        </View>
                        <IconButton
                          icon={Plus}
                          label="Joindre un document"
                          onPress={() => attach()}
                        />
                      </View>
                      <View
                        style={[
                          s.row,
                          {
                            backgroundColor: c.tint,
                            padding: 14,
                            borderRadius: 16,
                          },
                        ]}
                      >
                        <WifiOff size={17} color={c.accent} />
                        <Txt style={{ flex: 1, color: c.accent, fontSize: 12 }}>
                          Les fichiers ajoutés sont copiés sur cet appareil et
                          restent disponibles hors ligne.
                        </Txt>
                      </View>
                      {trip.documents.map((d) => (
                        <View
                          key={d.id}
                          style={[
                            s.card,
                            {
                              backgroundColor: c.card,
                              borderColor: c.line,
                              gap: 12,
                            },
                          ]}
                        >
                          <View style={s.row}>
                            <FileText size={23} color={c.accent} />
                            <View style={{ flex: 1 }}>
                              <Txt style={s.label} numberOfLines={2}>
                                {d.name}
                              </Txt>
                              <Txt style={{ fontSize: 11, color: c.muted }}>
                                {trip.items.find((i) => i.id === d.itemId)
                                  ?.title ?? "Document du voyage"}
                              </Txt>
                            </View>
                            <IconButton
                              icon={Trash2}
                              label={`Supprimer ${d.name}`}
                              onPress={() =>
                                ask("Retirer ce document ?", d.name, () =>
                                  updateTrip({
                                    ...trip,
                                    documents: trip.documents.filter(
                                      (x) => x.id !== d.id,
                                    ),
                                  }),
                                )
                              }
                            />
                          </View>
                          {d.mime.startsWith("image/") && (
                            <Image
                              source={{ uri: d.uri }}
                              resizeMode="contain"
                              style={{
                                width: "100%",
                                height: 180,
                                borderRadius: 14,
                              }}
                            />
                          )}
                          <Button
                            label="Consulter le document"
                            icon={FileText}
                            onPress={() => setViewingDocument(d)}
                            subtle
                          />
                        </View>
                      ))}
                      {trip.documents.length === 0 && (
                        <Empty
                          icon={FileText}
                          title="Les essentiels, même sans réseau"
                          description="PDF de réservation, billets ou images : gardez-les avec vous."
                          action={
                            <Button
                              label="Joindre un document"
                              onPress={() => attach()}
                              subtle
                            />
                          }
                        />
                      )}
                    </ScrollView>
                  )}
                  <View
                    style={{
                      borderTopWidth: 1,
                      borderColor: c.line,
                      paddingHorizontal: 22,
                      paddingVertical: 12,
                      backgroundColor: c.card,
                    }}
                  >
                    <View style={s.between}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Txt
                          style={{
                            fontSize: 10,
                            color: saveError ? c.coral : c.muted,
                          }}
                        >
                          {saveError ? "Enregistrement à vérifier" : saveStatus}
                        </Txt>
                        <Txt style={{ fontSize: 10, color: c.muted }}>
                          Votre voyage, à votre rythme.
                        </Txt>
                      </View>
                      <Button
                        label="Ajouter"
                        icon={Plus}
                        onPress={() => setEditor({ type: "add" })}
                      />
                    </View>
                  </View>
                </>
              )}
              {saveError && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    run(async () => {
                      await saveLibrary(library);
                      setSaveError("");
                      setSaveStatus("Enregistré sur cet iPhone");
                    })
                  }
                  style={{ padding: 14, backgroundColor: c.tint }}
                >
                  <Txt style={{ color: c.coral, fontSize: 12 }}>
                    {saveError} Touchez pour réessayer.
                  </Txt>
                </Pressable>
              )}
            </View>
          </SafeAreaView>
          {editor?.type === "trip" && (
            <TripForm
              trip={editor.trip}
              onClose={() => setEditor(undefined)}
              onSave={(t) =>
                editor.trip ? (updateTrip(t), setEditor(undefined)) : addTrip(t)
              }
            />
          )}
          {trip && editor?.type === "step" && (
            <StepForm
              step={editor.step}
              onClose={() => setEditor(undefined)}
              onSave={(step) => {
                updateTrip({
                  ...trip,
                  steps: editor.step
                    ? trip.steps.map((st) => (st.id === step.id ? step : st))
                    : [...trip.steps, step],
                });
                setEditor(undefined);
              }}
              onDelete={
                editor.step
                  ? () =>
                      ask(
                        "Supprimer cette étape ?",
                        "Ses activités, lieux et logements seront supprimés. Les documents resteront disponibles.",
                        () => {
                          const removed = new Set(
                            trip.items
                              .filter((i) => i.stepId === editor.step!.id)
                              .map((i) => i.id),
                          );
                          updateTrip({
                            ...trip,
                            steps: trip.steps.filter(
                              (st) => st.id !== editor.step!.id,
                            ),
                            items: trip.items.filter((i) => !removed.has(i.id)),
                            documents: trip.documents.map((d) =>
                              d.itemId && removed.has(d.itemId)
                                ? { ...d, itemId: undefined }
                                : d,
                            ),
                          });
                          setEditor(undefined);
                        },
                      )
                  : undefined
              }
            />
          )}
          {trip && editor?.type === "item" && (
            <ItemForm
              trip={trip}
              item={editor.item}
              kind={editor.kind}
              stepId={editor.stepId}
              day={editor.day}
              point={editor.point}
              onClose={() => setEditor(undefined)}
              onSave={(item) => {
                updateTrip({
                  ...trip,
                  items: editor.item
                    ? trip.items.map((i) => (i.id === item.id ? item : i))
                    : [...trip.items, item],
                });
                setEditor(undefined);
              }}
              onDelete={
                editor.item ? () => removeItem(editor.item!) : undefined
              }
            />
          )}
          {trip && editor?.type === "add" && (
            <Sheet
              title="Un détail de plus"
              onClose={() => setEditor(undefined)}
            >
              <View style={{ gap: 12 }}>
                <Button
                  label="Une étape"
                  icon={Route}
                  subtle
                  onPress={() => setEditor({ type: "step" })}
                />
                <Button
                  label="Une activité"
                  icon={Sun}
                  subtle
                  onPress={() =>
                    addItem("activity", {
                      stepId: tab === "days" ? activeStep?.id : undefined,
                      day:
                        tab === "days" && activeStep
                          ? day - stepOffset(trip, activeStep.id)
                          : undefined,
                    })
                  }
                />
                <Button
                  label="Un logement"
                  icon={BedDouble}
                  subtle
                  onPress={() => addItem("stay")}
                />
                <Button
                  label="Un lieu ou un favori"
                  icon={MapPin}
                  subtle
                  onPress={() => addItem("place")}
                />
                <Button
                  label="Un document"
                  icon={FileText}
                  subtle
                  onPress={() => {
                    setEditor(undefined);
                    attach();
                  }}
                />
              </View>
            </Sheet>
          )}
          {editor?.type === "settings" && (
            <Sheet
              title={trip ? "Votre voyage" : "Les petits réglages"}
              onClose={() => setEditor(undefined)}
            >
              <View style={{ gap: 14 }}>
                {trip && (
                  <>
                    <Button
                      label="Modifier le nom, les dates, la photo"
                      icon={Pencil}
                      subtle
                      onPress={() => setEditor({ type: "trip", trip })}
                    />
                    <Button
                      label="Transmettre une copie"
                      icon={Share2}
                      onPress={() =>
                        run(async () => {
                          await exportTrip(trip);
                        })
                      }
                    />
                    <Txt style={{ fontSize: 12, color: c.muted }}>
                      Le fichier contient le programme, la photo et les
                      documents. Votre conjointe pourra l’importer depuis
                      l’accueil de HuGoTrip. Les deux copies évoluent
                      séparément.
                    </Txt>
                    <Button
                      label="Dupliquer ce voyage"
                      icon={Copy}
                      subtle
                      onPress={() => addTrip(duplicateTrip(trip))}
                    />
                    <Button
                      label="Supprimer ce voyage"
                      icon={Trash2}
                      danger
                      onPress={() =>
                        ask(
                          "Supprimer ce voyage ?",
                          `« ${trip.title} » sera retiré de cet appareil. Pensez à en transmettre une copie si vous souhaitez le conserver.`,
                          () => {
                            setLibrary((p) => ({
                              ...p,
                              trips: p.trips.filter((t) => t.id !== trip.id),
                            }));
                            setTripId(undefined);
                            setEditor(undefined);
                          },
                        )
                      }
                    />
                    <View
                      style={{
                        height: 1,
                        backgroundColor: c.line,
                        marginVertical: 8,
                      }}
                    />
                  </>
                )}
                <Txt style={s.h3}>L’ambiance</Txt>
                <View style={[s.row, { gap: 8 }]}>
                  {(
                    [
                      ["system", "Automatique", Settings2],
                      ["light", "Clair", Sun],
                      ["dark", "Sombre", Moon],
                    ] as const
                  ).map(([key, label, Icon]) => (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: library.theme === key }}
                      onPress={() => setLibrary((p) => ({ ...p, theme: key }))}
                      style={[
                        s.chip,
                        {
                          backgroundColor:
                            library.theme === key ? c.tint : c.soft,
                          flex: 1,
                          alignItems: "center",
                          gap: 6,
                          paddingVertical: 14,
                        },
                      ]}
                    >
                      <Icon
                        color={library.theme === key ? c.accent : c.muted}
                        size={19}
                      />
                      <Txt
                        style={{
                          fontSize: 11,
                          color: library.theme === key ? c.accent : c.muted,
                        }}
                      >
                        {label}
                      </Txt>
                    </Pressable>
                  ))}
                </View>
                {!trip && (
                  <Button
                    label="Ajouter le parcours en Thaïlande"
                    icon={Route}
                    subtle
                    onPress={() => addTrip(makeExample())}
                  />
                )}
                <View style={{ gap: 8, marginTop: 10 }}>
                  <Txt style={s.label}>HuGoTrip · Première version</Txt>
                  <Txt style={{ color: c.muted, fontSize: 12 }}>
                    Vos données restent sur cet appareil. Supprimer
                    l’application peut les effacer : exportez régulièrement vos
                    voyages. Aucun compte, publicité ou abonnement.
                  </Txt>
                </View>
              </View>
            </Sheet>
          )}
          {notice && (
            <Sheet
              compact
              title={notice.title}
              onClose={() => setNotice(undefined)}
            >
              <Txt style={{ marginBottom: 24 }}>{notice.message}</Txt>
              <Button
                label={notice.confirm ? "Confirmer" : "Compris"}
                icon={Check}
                danger={!!notice.confirm}
                onPress={() => {
                  const cb = notice.confirm;
                  setNotice(undefined);
                  cb?.();
                }}
              />
              {notice.confirm && (
                <View style={{ marginTop: 12 }}>
                  <Button
                    label="Annuler"
                    subtle
                    icon={X}
                    onPress={() => setNotice(undefined)}
                  />
                </View>
              )}
            </Sheet>
          )}
          {viewingDocument && (
            <DocumentViewer
              document={viewingDocument}
              onClose={() => setViewingDocument(undefined)}
              onShare={() => run(() => showDocument(viewingDocument))}
            />
          )}
          {busy && (
            <View
              accessibilityRole="progressbar"
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: "#00000055",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  backgroundColor: c.card,
                  padding: 28,
                  borderRadius: 22,
                  gap: 14,
                }}
              >
                <ActivityIndicator color={c.accent} />
                <Txt>Un instant…</Txt>
              </View>
            </View>
          )}
        </Theme.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ItemCard({
  trip,
  item,
  onEdit,
  onDone,
  onFavorite,
  onMap,
  onLink,
  drag,
  onAttach,
  onDocument,
}: {
  trip: Trip;
  item: Item;
  onEdit: () => void;
  onDone: () => void;
  onFavorite: () => void;
  onMap: () => void;
  onLink: () => void;
  drag?: () => void;
  onAttach: () => void;
  onDocument: (d: Attachment) => void;
}) {
  const c = usePalette();
  const Icon =
    item.kind === "stay" ? BedDouble : item.kind === "place" ? MapPin : Sun;
  const step = trip.steps.find((s) => s.id === item.stepId);
  const date = itemDate(trip, item);
  const docs = trip.documents.filter((d) => d.itemId === item.id);
  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: c.card,
          borderColor: conflicts(trip, item) ? c.coral : c.line,
          gap: 12,
        },
      ]}
    >
      <View style={[s.row, { alignItems: "flex-start" }]}>
        <View
          style={{
            backgroundColor: item.done ? c.tint : c.soft,
            borderRadius: 14,
            padding: 11,
          }}
        >
          <Icon size={19} color={item.done ? c.accent : c.ink} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Modifier ${item.title}`}
          onPress={onEdit}
          onLongPress={drag}
          delayLongPress={180}
          style={{ flex: 1, gap: 3 }}
        >
          <Txt
            style={[
              s.h3,
              {
                fontSize: 16,
                textDecorationLine: item.done ? "line-through" : "none",
                opacity: item.done ? 0.6 : 1,
              },
            ]}
          >
            {item.title}
          </Txt>
          <Txt style={{ fontSize: 11, color: c.muted }}>
            {step?.name}
            {item.kind !== "place"
              ? ` · ${date ? formatDate(date, true) : `Jour ${stepOffset(trip, item.stepId) + item.day + 1}`}`
              : ""}
            {item.endDate ? ` → ${formatDate(item.endDate, true)}` : ""}
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            item.favorite ? "Retirer des favoris" : "Ajouter aux favoris"
          }
          onPress={onFavorite}
          style={{ padding: 5 }}
        >
          <Heart
            size={18}
            fill={item.favorite ? c.coral : "transparent"}
            color={item.favorite ? c.coral : c.muted}
          />
        </Pressable>
      </View>
      {(item.time ||
        item.duration ||
        item.booked ||
        item.fixedDate ||
        item.kind === "stay") && (
        <View style={[s.row, { flexWrap: "wrap", gap: 8 }]}>
          {!!item.time && (
            <View style={[s.row, { gap: 4 }]}>
              <Clock3 size={12} color={c.muted} />
              <Txt style={{ fontSize: 11, color: c.muted }}>
                {item.time}
                {item.duration ? ` · ${item.duration}` : ""}
              </Txt>
            </View>
          )}
          {!item.time && !!item.duration && (
            <Txt style={{ fontSize: 11, color: c.muted }}>{item.duration}</Txt>
          )}
          {item.kind === "stay" || item.booked ? (
            <Txt
              style={{
                fontSize: 10,
                color: item.booked ? c.accent : c.coral,
                backgroundColor: item.booked ? c.tint : c.soft,
                paddingHorizontal: 8,
                borderRadius: 8,
              }}
            >
              {item.booked ? "Réservé" : "À réserver"}
            </Txt>
          ) : null}
          {item.fixedDate && (
            <Txt style={{ fontSize: 10, color: c.muted }}>Date fixe</Txt>
          )}
        </View>
      )}
      {conflicts(trip, item) && (
        <Txt style={{ fontSize: 12, color: c.coral }}>
          Cette réservation ne correspond plus aux dates de l’étape.
        </Txt>
      )}
      {!!item.address && (
        <Txt style={{ fontSize: 12, color: c.muted }}>{item.address}</Txt>
      )}
      {!!item.notes && (
        <Txt style={{ fontSize: 13, color: c.muted }}>{item.notes}</Txt>
      )}
      {!!item.price && <Txt style={{ fontSize: 12 }}>Prix : {item.price}</Txt>}
      {!!item.reference && (
        <Txt style={{ fontSize: 12 }}>Confirmation : {item.reference}</Txt>
      )}
      {docs.map((d) => (
        <Pressable
          key={d.id}
          onPress={() => onDocument(d)}
          style={[s.row, { gap: 7, paddingVertical: 4 }]}
        >
          <FileText size={14} color={c.accent} />
          <Txt
            numberOfLines={1}
            style={{ fontSize: 12, color: c.accent, flex: 1 }}
          >
            {d.name}
          </Txt>
        </Pressable>
      ))}
      <View
        style={[
          s.between,
          { paddingTop: 9, borderTopWidth: 1, borderColor: c.line },
        ]}
      >
        <View style={[s.row, { gap: 5 }]}>
          <IconButton
            icon={Navigation}
            label={`Ouvrir ${item.title} dans Plans`}
            onPress={onMap}
          />
          {!!item.link && (
            <IconButton
              icon={ArrowRight}
              label={`Ouvrir le lien de ${item.title}`}
              onPress={onLink}
            />
          )}
          <IconButton
            icon={FileText}
            label={`Joindre un document à ${item.title}`}
            onPress={onAttach}
          />
        </View>
        {item.kind === "activity" ? (
          <IconButton
            icon={item.done ? CheckCheck : Check}
            label={
              item.done
                ? "Marquer comme non réalisée"
                : "Marquer comme réalisée"
            }
            onPress={onDone}
            active={item.done}
          />
        ) : (
          <IconButton
            icon={Pencil}
            label={`Modifier les détails de ${item.title}`}
            onPress={onEdit}
          />
        )}
      </View>
    </View>
  );
}
