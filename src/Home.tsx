import React, { useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  View,
  useWindowDimensions,
} from "react-native";
import {
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Route,
  Settings2,
  ShieldCheck,
} from "lucide-react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
import { Trip, expectedNights, formatDate, plannedEndDate } from "./model";
import { Button, IconButton, Txt, s, usePalette } from "./ui";
export type HomeView = "grid" | "list";
function Artwork({ trip }: { trip: Trip }) {
  const variant = [...trip.title].reduce((n, c) => n + c.charCodeAt(0), 0) % 3;
  const colors = [
    ["#DCEAE4", "#75ABA0", "#2F7168", "#F1D9A6"],
    ["#E6E7ED", "#9BAEBE", "#546E84", "#F6E1BD"],
    ["#F1E5D8", "#C59C80", "#8D6B55", "#F6DFB1"],
  ][variant];
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 360 260"
      preserveAspectRatio="xMidYMid slice"
    >
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors[0]} />
          <Stop offset="1" stopColor={colors[3]} />
        </LinearGradient>
      </Defs>
      <Rect width="360" height="260" fill="url(#sky)" />
      <Circle cx="270" cy="69" r="29" fill="#FFF2CD" />
      {variant === 0 ? (
        <>
          <Path
            d="M0 151 Q72 100 130 160 Q225 110 360 161 V260 H0Z"
            fill={colors[1]}
          />
          <Path d="M0 210 Q135 150 360 187 V260 H0Z" fill={colors[2]} />
          <Path d="M0 249 Q160 198 360 239 V260 H0Z" fill={colors[3]} />
          <Path
            d="M48 211 Q70 158 61 115 M61 124 Q26 115 24 141 M61 124 Q89 102 104 126 M61 124 Q87 133 91 151"
            stroke={colors[2]}
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
          />
        </>
      ) : variant === 1 ? (
        <>
          <Path
            d="M0 202 L108 69 L214 199 L275 119 L360 209 V260 H0Z"
            fill={colors[1]}
          />
          <Path
            d="M61 127 L108 69 L150 120 L124 109 L109 121 L96 109Z"
            fill="#F5F5EA"
          />
          <Path
            d="M0 234 L79 165 L182 242 L277 187 L360 225 V260 H0Z"
            fill={colors[2]}
          />
          <Path d="M155 260 Q186 209 235 220 Q205 240 223 260" fill="#B7D6D6" />
        </>
      ) : (
        <>
          <Path
            d="M0 183 Q105 131 212 181 Q291 153 360 172 V260 H0Z"
            fill={colors[1]}
          />
          <Path d="M0 241 Q148 184 360 224 V260 H0Z" fill={colors[2]} />
          <Path
            d="M125 204 V142 H150 V118 H173 V142 H198 V204 M114 142 H208 L161 96Z"
            fill={colors[2]}
          />
          <Path d="M152 204 V173 Q161 161 170 173 V204Z" fill={colors[0]} />
        </>
      )}
    </Svg>
  );
}
function TripVisual({ trip }: { trip: Trip }) {
  return trip.cover ? (
    <Image
      source={{ uri: trip.cover }}
      style={{ width: "100%", height: "100%" }}
      resizeMode="cover"
    />
  ) : (
    <Artwork trip={trip} />
  );
}
export function Home({
  trips,
  view,
  onView,
  onOpen,
  onCreate,
  onImport,
  onSettings,
  onExample,
}: {
  trips: Trip[];
  view: HomeView;
  onView: (v: HomeView) => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onImport: () => void;
  onSettings: () => void;
  onExample: () => void;
}) {
  const c = usePalette();
  const { width: screenWidth } = useWindowDimensions();
  const [width, setWidth] = useState(Math.min(screenWidth, 760));
  const columns = width >= 650 ? 3 : 2;
  const tileWidth = (width - 44 - 12 * (columns - 1)) / columns;
  const dateRange = (t: Trip) =>
    t.startDate
      ? `${formatDate(t.startDate, true)} – ${formatDate(plannedEndDate(t)!, true)}`
      : "Dates à définir";
  const count = trips.length;
  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View
        style={[
          s.between,
          { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 20 },
        ]}
      >
        <View style={[s.row, { gap: 9 }]}>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c.ink,
            }}
          >
            <Route size={19} color={c.bg} />
          </View>
          <Txt style={{ fontFamily: "DMB", fontSize: 19, letterSpacing: -0.8 }}>
            HuGoTrip<Txt style={{ color: c.accent }}> .</Txt>
          </Txt>
        </View>
        <IconButton icon={Settings2} label="Réglages" onPress={onSettings} />
      </View>
      <View style={{ paddingHorizontal: 22, paddingBottom: 18, gap: 16 }}>
        <View style={s.between}>
          <View style={{ gap: 4 }}>
            <Txt
              accessibilityRole="header"
              style={[s.h1, { fontSize: 31, lineHeight: 38 }]}
            >
              Nos voyages
            </Txt>
            <Txt style={{ fontSize: 13, color: c.muted }}>
              Les prochaines aventures se préparent ici.
            </Txt>
          </View>
        </View>
        <View style={s.between}>
          <View style={[s.row, { gap: 6 }]}>
            <View
              style={{
                height: 6,
                width: 6,
                borderRadius: 3,
                backgroundColor: c.accent,
              }}
            />
            <Txt style={{ fontSize: 12, color: c.muted }}>
              {count} voyage{count > 1 ? "s" : ""}
            </Txt>
          </View>
          <View
            style={{
              flexDirection: "row",
              backgroundColor: c.soft,
              borderRadius: 15,
              padding: 4,
              gap: 3,
            }}
          >
            {(
              [
                ["grid", "Mosaïque", LayoutGrid],
                ["list", "Liste", List],
              ] as const
            ).map(([key, label, Icon]) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`Afficher en ${label.toLowerCase()}`}
                accessibilityState={{ selected: view === key }}
                onPress={() => onView(key)}
                style={[
                  s.row,
                  {
                    gap: 6,
                    paddingHorizontal: 11,
                    paddingVertical: 9,
                    borderRadius: 12,
                    backgroundColor: view === key ? c.card : "transparent",
                    ...(view === key ? s.shadow : {}),
                  },
                ]}
              >
                <Icon size={16} color={view === key ? c.accent : c.muted} />
                <Txt
                  style={{
                    fontSize: 11,
                    fontFamily: "DMB",
                    color: view === key ? c.ink : c.muted,
                  }}
                >
                  {label}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      <FlatList
        key={`${view}-${columns}`}
        data={trips}
        numColumns={view === "grid" ? columns : 1}
        keyExtractor={(t) => t.id}
        columnWrapperStyle={view === "grid" ? { gap: 12 } : undefined}
        contentContainerStyle={{
          paddingHorizontal: 22,
          paddingBottom: 22,
          gap: 14,
          ...(!count ? { flexGrow: 1 } : {}),
        }}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              paddingVertical: 16,
              gap: 20,
            }}
          >
            <View
              style={{
                borderRadius: 28,
                padding: 25,
                alignItems: "center",
                gap: 13,
                backgroundColor: c.card,
                borderWidth: 1,
                borderColor: c.line,
              }}
            >
              <View
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 25,
                  backgroundColor: c.tint,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MapPin size={30} color={c.accent} />
              </View>
              <Txt style={[s.h2, { textAlign: "center", fontSize: 22 }]}>
                Où part-on ensuite ?
              </Txt>
              <Txt
                style={{ textAlign: "center", color: c.muted, fontSize: 13 }}
              >
                Créez un voyage pour réunir vos étapes, vos activités et vos
                bonnes adresses.
              </Txt>
              <Button label="Créer mon premier voyage" onPress={onCreate} />
            </View>
            <Button
              label="Essayer le parcours en Thaïlande"
              icon={Route}
              onPress={onExample}
              subtle
            />
          </View>
        }
        renderItem={({ item: t }) =>
          view === "grid" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ouvrir ${t.title}`}
              onPress={() => onOpen(t.id)}
              style={({ pressed }) => ({
                width: tileWidth,
                borderRadius: 22,
                overflow: "hidden",
                backgroundColor: c.card,
                borderWidth: 1,
                borderColor: c.line,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <View
                style={{
                  height: Math.max(125, tileWidth * 0.85),
                  backgroundColor: c.water,
                }}
              >
                <TripVisual trip={t} />
                <View
                  style={{
                    position: "absolute",
                    top: 10,
                    left: 10,
                    backgroundColor: "#FFFFFFE8",
                    borderRadius: 9,
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                  }}
                >
                  <Txt
                    style={{
                      color: "#163F44",
                      fontSize: 10,
                      fontFamily: "DMB",
                    }}
                  >
                    {t.startDate ? t.startDate.slice(0, 4) : "À prévoir"}
                  </Txt>
                </View>
              </View>
              <View style={{ padding: 13, gap: 8 }}>
                <Txt
                  numberOfLines={2}
                  style={{
                    fontFamily: "DMB",
                    fontSize: 16,
                    lineHeight: 21,
                    minHeight: 42,
                  }}
                >
                  {t.title}
                </Txt>
                <Txt numberOfLines={1} style={{ fontSize: 10, color: c.muted }}>
                  {dateRange(t)}
                </Txt>
                <View
                  style={[
                    s.between,
                    {
                      gap: 4,
                      paddingTop: 8,
                      borderTopWidth: 1,
                      borderColor: c.line,
                    },
                  ]}
                >
                  <Txt style={{ fontSize: 10, color: c.muted }}>
                    {t.steps.length} étape{t.steps.length > 1 ? "s" : ""} ·{" "}
                    {expectedNights(t)} nuits
                  </Txt>
                  <ArrowUpRight size={15} color={c.accent} />
                </View>
              </View>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ouvrir ${t.title}`}
              onPress={() => onOpen(t.id)}
              style={({ pressed }) => [
                s.row,
                {
                  padding: 10,
                  borderRadius: 22,
                  gap: 14,
                  backgroundColor: c.card,
                  borderWidth: 1,
                  borderColor: c.line,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <View
                style={{
                  width: 86,
                  height: 104,
                  borderRadius: 15,
                  overflow: "hidden",
                  backgroundColor: c.water,
                }}
              >
                <TripVisual trip={t} />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Txt
                  numberOfLines={2}
                  style={[s.h3, { fontSize: 16, lineHeight: 21 }]}
                >
                  {t.title}
                </Txt>
                <View style={[s.row, { gap: 5 }]}>
                  <CalendarDays size={12} color={c.muted} />
                  <Txt
                    numberOfLines={1}
                    style={{ fontSize: 11, color: c.muted, flex: 1 }}
                  >
                    {dateRange(t)}
                  </Txt>
                </View>
                <Txt numberOfLines={1} style={{ fontSize: 11, color: c.muted }}>
                  {t.steps.length
                    ? `${t.steps[0].name}${t.steps.length > 1 ? ` + ${t.steps.length - 1} étape${t.steps.length > 2 ? "s" : ""}` : ""}`
                    : "Votre itinéraire à imaginer"}{" "}
                  · {expectedNights(t)} nuits
                </Txt>
              </View>
              <ArrowUpRight size={18} color={c.accent} />
            </Pressable>
          )
        }
      />
      <View
        style={{
          paddingHorizontal: 22,
          paddingTop: 12,
          paddingBottom: 10,
          gap: 12,
          borderTopWidth: 1,
          borderColor: c.line,
          backgroundColor: c.card,
        }}
      >
        <View style={[s.row, { gap: 10 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Recevoir un voyage"
            onPress={onImport}
            style={[
              s.row,
              {
                padding: 14,
                borderRadius: 16,
                backgroundColor: c.soft,
                gap: 7,
              },
            ]}
          >
            <ArrowDownToLine size={17} color={c.ink} />
            <Txt style={{ fontFamily: "DMB", fontSize: 12 }}>Importer</Txt>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Créer un voyage"
            onPress={onCreate}
            style={[
              s.row,
              {
                flex: 1,
                justifyContent: "center",
                backgroundColor: c.accent,
                padding: 14,
                borderRadius: 16,
                gap: 7,
              },
            ]}
          >
            <Plus color={c.bg} size={19} />
            <Txt style={{ color: c.bg, fontFamily: "DMB", fontSize: 13 }}>
              Nouveau voyage
            </Txt>
          </Pressable>
        </View>
        <View style={[s.row, { justifyContent: "center", gap: 5 }]}>
          <ShieldCheck size={11} color={c.muted} />
          <Txt style={{ fontSize: 10, color: c.muted }}>
            Un espace privé, pour vos voyages à deux.
          </Txt>
        </View>
      </View>
    </View>
  );
}
