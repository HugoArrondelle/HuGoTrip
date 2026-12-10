import React, { useState, useRef, useEffect } from "react";
import { Image, Pressable, Switch, View } from "react-native";
import { Check, ImagePlus, Trash2 } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import {
  Item,
  Step,
  Trip,
  TripSchema,
  ItemSchema,
  StepSchema,
  addDays,
  emptyItem,
  stepOffset,
  uid,
  totalNights,
  expectedNights,
  plannedEndDate,
  dayDiff,
  journeyNights,
  activityDay,
} from "./model";
import { Button, Field, Sheet, Txt, s, usePalette } from "./ui";
import { keepImage } from "./files";
import {
  Destination,
  exactDestination,
  localDestinations,
  searchDestinations,
} from "./geocoding";

export const inputDate = (iso?: string) =>
  iso ? iso.split("-").reverse().join("/") : "";
export function parseDate(input: string) {
  if (!input.trim()) return undefined;
  const m = input.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) throw new Error("Utilisez une date au format JJ/MM/AAAA.");
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  if (!TripSchema.shape.startDate.safeParse(iso).success)
    throw new Error("Cette date n’existe pas.");
  return iso;
}
function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (b: boolean) => void;
}) {
  const c = usePalette();
  return (
    <View style={[s.between, { paddingVertical: 12 }]}>
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.accent, false: c.line }}
      />
    </View>
  );
}
function ErrorText({ error }: { error: string }) {
  const c = usePalette();
  return error ? (
    <Txt accessibilityRole="alert" style={{ color: c.coral, marginBottom: 15 }}>
      {error}
    </Txt>
  ) : null;
}
export function TripForm({
  trip,
  onSave,
  onClose,
}: {
  trip?: Trip;
  onSave: (t: Trip) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(trip?.title ?? ""),
    [start, setStart] = useState(inputDate(trip?.startDate)),
    [cover, setCover] = useState(trip?.cover),
    [end, setEnd] = useState(
      inputDate(trip ? plannedEndDate(trip) : undefined),
    ),
    [days, setDays] = useState(trip ? String(expectedNights(trip) + 1) : "1"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const validDate = (text: string) => {
    try {
      return parseDate(text);
    } catch {
      return undefined;
    }
  };
  const changeStart = (text: string) => {
    setStart(text);
    if (!text.trim()) {
      setEnd("");
      return;
    }
    const first = validDate(text),
      last = validDate(end);
    if (first && last && last >= first)
      setDays(String(dayDiff(first, last) + 1));
    else if (
      first &&
      !end.trim() &&
      Number.isInteger(Number(days)) &&
      Number(days) >= 1 &&
      Number(days) <= 3651
    )
      setEnd(inputDate(addDays(first, Number(days) - 1)));
  };
  const changeEnd = (text: string) => {
    setEnd(text);
    const first = validDate(start),
      last = validDate(text);
    if (first && last && last >= first)
      setDays(String(dayDiff(first, last) + 1));
  };
  const changeDays = (text: string) => {
    setDays(text);
    const first = validDate(start);
    if (
      first &&
      text.trim() &&
      Number.isInteger(Number(text)) &&
      Number(text) >= 1 &&
      Number(text) <= 3651
    )
      setEnd(inputDate(addDays(first, Number(text) - 1)));
  };
  const photo = async () => {
    setBusy(true);
    try {
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.7,
      });
      if (!r.canceled) setCover(await keepImage(r.assets[0].uri));
    } catch {
      setError(
        "Impossible de conserver cette photo. Vérifiez l’accès à votre photothèque.",
      );
    } finally {
      setBusy(false);
    }
  };
  const submit = () => {
    try {
      if (!title.trim()) throw new Error("Donnez un nom au voyage.");
      const count = Number(days);
      if (!days.trim() || !Number.isInteger(count) || count < 1 || count > 3651)
        throw new Error("Indiquez un nombre de jours compris entre 1 et 3651.");
      const departure = parseDate(start),
        returnDate = parseDate(end);
      if (returnDate && !departure)
        throw new Error(
          "Renseignez le départ pour définir une date de retour.",
        );
      if (departure && returnDate && returnDate < departure)
        throw new Error("Le retour ne peut pas précéder le départ.");
      const nights =
        departure && returnDate ? dayDiff(departure, returnDate) : count - 1;
      onSave(
        TripSchema.parse({
          ...trip,
          id: trip?.id ?? uid(),
          title: title.trim(),
          startDate: departure,
          endDate: departure
            ? (returnDate ?? addDays(departure, nights))
            : undefined,
          plannedNights: nights,
          cover,
          steps: trip?.steps ?? [],
          items: trip?.items ?? [],
          documents: trip?.documents ?? [],
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vérifiez les informations.");
    }
  };
  return (
    <Sheet
      title={trip ? "Modifier le voyage" : "Un nouveau départ"}
      onClose={onClose}
    >
      <Field
        label="Nom du voyage"
        value={title}
        onChangeText={setTitle}
        placeholder="Un été en Italie…"
      />
      <Field
        label="Date de départ (facultative)"
        value={start}
        onChangeText={changeStart}
        placeholder="JJ/MM/AAAA"
        hint="Sans date, le programme s’affiche en Jour 1, Jour 2…"
      />
      <Field
        label="Date de retour (facultative)"
        value={end}
        onChangeText={changeEnd}
        placeholder="JJ/MM/AAAA"
      />
      <Field
        label="Nombre de jours du voyage"
        value={days}
        onChangeText={changeDays}
        keyboardType="number-pad"
        placeholder="20"
        hint={
          Number(days) >= 1
            ? `${days} jours = ${Math.max(0, Number(days) - 1)} nuits prévues. Cette durée reste fixe quand vous ajustez les étapes.`
            : "Les nuits prévues correspondent à la différence entre les dates de départ et de retour."
        }
      />
      {cover && (
        <Image
          source={{ uri: cover }}
          style={{
            width: "100%",
            height: 140,
            borderRadius: 18,
            marginBottom: 15,
          }}
        />
      )}
      <Button
        label={cover ? "Changer la photo" : "Choisir une photo"}
        onPress={photo}
        icon={ImagePlus}
        subtle
        disabled={busy}
      />
      <View style={{ height: 20 }} />
      <ErrorText error={error} />
      <Button
        label={trip ? "Enregistrer" : "Créer mon voyage"}
        onPress={submit}
        icon={Check}
        disabled={busy}
      />
    </Sheet>
  );
}
export function StepForm({
  step,
  onSave,
  onDelete,
  onClose,
}: {
  step?: Step;
  onSave: (s: Step) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const c = usePalette();
  const [name, setName] = useState(step?.name ?? ""),
    [nights, setNights] = useState(String(step?.nights ?? 1));
  const [selected, setSelected] = useState<Destination | undefined>(
    step?.lat !== undefined && step?.lon !== undefined
      ? { name: step.name, label: step.name, lat: step.lat, lon: step.lon }
      : undefined,
  );
  const [results, setResults] = useState<Destination[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [unlocated, setUnlocated] = useState(false);
  const requestId = useRef(0);
  useEffect(
    () => () => {
      requestId.current++;
    },
    [],
  );
  const search = async () => {
    if (name.trim().length < 2) {
      setError("Saisissez au moins deux caractères.");
      return;
    }
    const id = ++requestId.current;
    setBusy(true);
    setError("");
    try {
      const list = await searchDestinations(name);
      if (id !== requestId.current) return;
      setResults(list);
      setUnlocated(true);
      if (!list.length)
        setError("Aucune destination trouvée. Précisez la ville et le pays.");
    } catch {
      if (id === requestId.current) {
        setError(
          "Recherche indisponible sans réseau. Les destinations proposées ci-dessous restent disponibles.",
        );
        setUnlocated(true);
      }
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  };
  const save = (withoutPosition = false) => {
    const location = selected ?? exactDestination(name);
    if (!location && !withoutPosition) {
      void search();
      return;
    }
    const result = StepSchema.safeParse({
      id: step?.id ?? uid(),
      name: name.trim(),
      nights: nights.trim() ? Number(nights) : NaN,
      lat: withoutPosition ? undefined : location?.lat,
      lon: withoutPosition ? undefined : location?.lon,
    });
    if (!result.success) {
      setError(
        "Indiquez une destination et un nombre de nuits compris entre 0 et 365.",
      );
      return;
    }
    onSave(result.data);
  };
  const suggestions = results.length ? results : localDestinations(name);
  return (
    <Sheet
      title={step ? "Modifier l’étape" : "Ajouter une étape"}
      onClose={onClose}
    >
      <Field
        label="Destination"
        value={name}
        onChangeText={(value) => {
          requestId.current++;
          setBusy(false);
          setName(value);
          setSelected(undefined);
          setResults([]);
          setError("");
          setUnlocated(false);
        }}
        placeholder="Ville, île ou région…"
        hint="Choisissez une destination : son emplacement est ajouté automatiquement."
      />
      {!selected && (
        <>
          <Button
            label={busy ? "Recherche…" : "Rechercher une destination"}
            subtle
            disabled={busy}
            onPress={() => void search()}
          />
          <View style={{ gap: 8, marginVertical: 14 }}>
            {suggestions.map((d, i) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Choisir ${d.label}`}
                key={`${d.lat}-${d.lon}-${i}`}
                onPress={() => {
                  requestId.current++;
                  setBusy(false);
                  setSelected(d);
                  setName(d.name);
                  setResults([]);
                  setError("");
                  setUnlocated(false);
                }}
                style={{
                  padding: 14,
                  borderRadius: 14,
                  backgroundColor: c.soft,
                }}
              >
                <Txt style={s.label}>{d.name}</Txt>
                <Txt style={{ fontSize: 12, color: c.muted }}>{d.label}</Txt>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {selected && (
        <View
          style={{
            padding: 14,
            backgroundColor: c.tint,
            borderRadius: 14,
            marginBottom: 15,
          }}
        >
          <Txt style={{ color: c.accent }}>✓ {selected.label}</Txt>
          <Txt style={{ fontSize: 12, color: c.muted }}>
            Emplacement ajouté à la carte
          </Txt>
        </View>
      )}
      <Field
        label="Nombre de nuits"
        value={nights}
        onChangeText={setNights}
        keyboardType="number-pad"
        hint="0 nuit pour une escale dans la journée. Les étapes suivantes se décalent automatiquement."
      />
      <ErrorText error={error} />
      <Button
        label="Enregistrer l’étape"
        icon={Check}
        disabled={busy}
        onPress={() => save()}
      />
      {unlocated && !selected && (
        <View style={{ marginTop: 12 }}>
          <Button
            label="Conserver l’étape sans position"
            subtle
            onPress={() => save(true)}
          />
          <Txt style={{ fontSize: 12, color: c.muted, marginTop: 8 }}>
            Vous pourrez rechercher son emplacement plus tard. Aucun point ne
            sera inventé.
          </Txt>
        </View>
      )}
      {onDelete && (
        <View style={{ marginTop: 16 }}>
          <Button
            label="Supprimer cette étape"
            icon={Trash2}
            danger
            onPress={onDelete}
          />
        </View>
      )}
    </Sheet>
  );
}
export function ItemForm({
  trip,
  item,
  kind,
  stepId,
  point,
  day,
  onSave,
  onDelete,
  onClose,
}: {
  trip: Trip;
  item?: Item;
  kind: Item["kind"];
  stepId: string;
  point?: { lat: number; lon: number };
  day?: number;
  onSave: (i: Item) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const initial = item ?? {
    ...emptyItem(kind, stepId),
    ...point,
    day: day ?? 0,
  };
  const [v, setV] = useState(initial);
  const c = usePalette();
  const [error, setError] = useState("");
  const [fixed, setFixed] = useState(!!v.fixedDate),
    [start, setStart] = useState(inputDate(v.fixedDate)),
    [end, setEnd] = useState(inputDate(v.endDate));
  const [lat, setLat] = useState(v.lat?.toFixed(5) ?? ""),
    [lon, setLon] = useState(v.lon?.toFixed(5) ?? "");
  const [travelDay, setTravelDay] = useState(
    String(
      (item?.fixedDate && trip.startDate
        ? dayDiff(trip.startDate, item.fixedDate)
        : activityDay(trip, initial)) + 1,
    ),
  );
  const [dayChanged, setDayChanged] = useState(false);
  const changeTravelDay = (text: string) => {
    setTravelDay(text);
    setDayChanged(true);
    if (
      fixed &&
      trip.startDate &&
      /^\d+$/.test(text) &&
      Number(text) >= 1 &&
      Number(text) <= journeyNights(trip) + 1
    )
      setStart(inputDate(addDays(trip.startDate, Number(text) - 1)));
  };
  const field = (
    key: keyof Item,
    label: string,
    placeholder = "",
    multiline = false,
  ) => (
    <Field
      key={key}
      label={label}
      value={String(v[key] ?? "")}
      onChangeText={(text) => setV({ ...v, [key]: text })}
      placeholder={placeholder}
      multiline={multiline}
      keyboardType={key === "link" ? "url" : "default"}
    />
  );
  const current = trip.steps.find((s) => s.id === v.stepId)!;
  const submit = () => {
    try {
      if (!v.title.trim()) throw new Error("Donnez un nom à cet élément.");
      if (
        kind === "activity" &&
        (!travelDay.trim() ||
          !Number.isInteger(Number(travelDay)) ||
          Number(travelDay) < 1 ||
          Number(travelDay) > journeyNights(trip) + 1)
      )
        throw new Error("Choisissez un jour appartenant au voyage.");
      const chosenDay =
        kind === "activity"
          ? Number(travelDay) - 1
          : stepOffset(trip, v.stepId) + v.day;
      if (v.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time))
        throw new Error("L’horaire doit être au format HH:MM (ex. 09:30).");
      if (v.link && !/^https?:\/\//i.test(v.link.trim()))
        throw new Error("Le lien doit commencer par https:// ou http://.");
      if (!!lat.trim() !== !!lon.trim())
        throw new Error("Renseignez la latitude et la longitude ensemble.");
      let fixedDate = fixed ? parseDate(start) : undefined;
      let endDate = kind === "stay" && fixed ? parseDate(end) : undefined;
      if (fixed && !fixedDate) throw new Error("Renseignez la date fixe.");
      if (v.booked && trip.startDate && !fixedDate) {
        fixedDate = addDays(trip.startDate, chosenDay);
        if (kind === "stay")
          endDate = addDays(
            trip.startDate,
            stepOffset(trip, v.stepId) + current.nights,
          );
      }
      if (endDate && fixedDate && endDate <= fixedDate)
        throw new Error("Le départ du logement doit suivre l’arrivée.");
      const result = ItemSchema.safeParse({
        ...v,
        scheduledDay:
          kind === "activity" && dayChanged
            ? Number(travelDay) - 1
            : v.scheduledDay,
        title: v.title.trim(),
        link: v.link.trim(),
        lat: lat.trim() ? Number(lat.replace(",", ".")) : undefined,
        lon: lon.trim() ? Number(lon.replace(",", ".")) : undefined,
        fixedDate,
        endDate,
      });
      if (!result.success)
        throw new Error(
          "Vérifiez les coordonnées et les informations saisies.",
        );
      onSave(result.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vérifiez les informations.");
    }
  };
  return (
    <Sheet
      title={
        item
          ? "Modifier"
          : kind === "stay"
            ? "Ajouter un logement"
            : kind === "place"
              ? "Garder un lieu"
              : "Ajouter une activité"
      }
      onClose={onClose}
    >
      {field(
        "title",
        kind === "stay"
          ? "Nom du logement"
          : kind === "place"
            ? "Nom du lieu"
            : "Nom de l’activité",
        kind === "stay" ? "Notre hôtel à Bangkok…" : "Visiter le Grand Palais…",
      )}
      <Txt style={s.label}>Étape</Txt>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 7,
          marginVertical: 12,
        }}
      >
        {trip.steps.map((st, i) => (
          <Pressable
            accessibilityRole="button"
            key={st.id}
            onPress={() => {
              setV({ ...v, stepId: st.id, day: 0, scheduledDay: undefined });
              if (kind === "activity") {
                setTravelDay(String(stepOffset(trip, st.id) + 1));
                setDayChanged(false);
              }
            }}
            style={[
              s.chip,
              { backgroundColor: st.id === v.stepId ? c.tint : c.soft },
            ]}
          >
            <Txt
              style={{
                color: st.id === v.stepId ? c.accent : c.muted,
                fontSize: 13,
              }}
            >
              {i + 1}. {st.name}
            </Txt>
          </Pressable>
        ))}
      </View>
      {kind === "activity" && (
        <Field
          label="Jour du voyage"
          value={travelDay}
          onChangeText={changeTravelDay}
          keyboardType="number-pad"
          hint={`De 1 à ${journeyNights(trip) + 1}. Changer de jour conserve le lieu, l’adresse et l’étape de l’activité.`}
        />
      )}
      {kind === "stay" && (
        <>
          <Field
            label="Jour dans cette étape"
            value={String(v.day + 1)}
            onChangeText={(n) => {
              if (/^\d*$/.test(n))
                setV({ ...v, day: Math.max(0, Number(n) - 1) });
            }}
            keyboardType="number-pad"
            hint={`De 1 à ${current.nights + 1}, jour du départ inclus.`}
          />
          {v.day > current.nights && (
            <Txt style={{ color: c.coral, marginBottom: 12 }}>
              Ce jour dépasse l’étape actuelle.
            </Txt>
          )}
        </>
      )}
      {kind === "activity" && (
        <View style={[s.row, { alignItems: "flex-start" }]}>
          <View style={{ flex: 1 }}>{field("time", "Horaire", "09:30")}</View>
          <View style={{ flex: 1 }}>{field("duration", "Durée", "2 h")}</View>
        </View>
      )}
      {field("address", "Adresse", "Adresse ou point de rendez-vous")}
      {field("link", "Lien", "https://maps.google.com/…")}
      {field("notes", "Notes", "Ce qu’on ne veut pas oublier…", true)}
      {kind !== "place" && (
        <>
          {field("price", "Prix (facultatif)", "120 € ou 4 500 THB")}
          {field(
            "reference",
            "Confirmation / référence",
            "Référence de réservation",
          )}
          <Toggle
            label="Réservé"
            value={v.booked}
            onChange={(booked) => setV({ ...v, booked })}
          />
          <Toggle
            label="Dates fixes"
            value={fixed}
            onChange={(b) => {
              setFixed(b);
              if (b && !start && trip.startDate)
                setStart(
                  inputDate(
                    addDays(
                      trip.startDate,
                      kind === "activity"
                        ? Number(travelDay) - 1
                        : stepOffset(trip, v.stepId) + v.day,
                    ),
                  ),
                );
              if (b && kind === "stay" && !end && trip.startDate)
                setEnd(
                  inputDate(
                    addDays(
                      trip.startDate,
                      stepOffset(trip, v.stepId) + current.nights,
                    ),
                  ),
                );
            }}
          />
          {fixed && (
            <>
              {
                <Field
                  label={
                    kind === "stay"
                      ? "Arrivée (JJ/MM/AAAA)"
                      : "Date fixe (JJ/MM/AAAA)"
                  }
                  value={start}
                  onChangeText={(text) => {
                    setStart(text);
                    if (kind === "activity" && trip.startDate) {
                      try {
                        const date = parseDate(text);
                        if (date) {
                          const n = dayDiff(trip.startDate, date);
                          if (n >= 0 && n <= journeyNights(trip)) {
                            setTravelDay(String(n + 1));
                            setDayChanged(true);
                          }
                        }
                      } catch {}
                    }
                  }}
                  placeholder="JJ/MM/AAAA"
                />
              }
              {kind === "stay" && (
                <Field
                  label="Départ (JJ/MM/AAAA)"
                  value={end}
                  onChangeText={setEnd}
                  placeholder="JJ/MM/AAAA"
                />
              )}
            </>
          )}
        </>
      )}
      <Toggle
        label="Dans nos favoris"
        value={v.favorite}
        onChange={(favorite) => setV({ ...v, favorite })}
      />
      <Field label="Latitude (facultative)" value={lat} onChangeText={setLat} />
      <Field
        label="Longitude (facultative)"
        value={lon}
        onChangeText={setLon}
      />
      <ErrorText error={error} />
      <Button
        label="Enregistrer"
        icon={Check}
        onPress={() => {
          if (v.day > current.nights && kind === "stay") {
            setError("Choisissez un jour appartenant à cette étape.");
            return;
          }
          submit();
        }}
      />
      {onDelete && (
        <View style={{ marginTop: 16 }}>
          <Button label="Supprimer" icon={Trash2} danger onPress={onDelete} />
        </View>
      )}
    </Sheet>
  );
}
