import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import DraggableFlatList, {
  NestableDraggableFlatList,
  NestableScrollContainer,
} from "react-native-draggable-flatlist";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Plus,
  Sun,
} from "lucide-react-native";
import {
  Trip,
  Item,
  Step,
  activitiesForDay,
  staysForDay,
  stepForDay,
  journeyNights,
  addDays,
  formatDate,
  stepOffset,
} from "./model";
import { RouteMap } from "./RouteMap";
import { Button, Empty, IconButton, Txt, s, usePalette } from "./ui";
export function JourneyDays({
  trip,
  selectedDay,
  onSelectDay,
  showMap,
  expandOnMount = false,
  renderItem,
  onAddActivity,
  onAddStep,
  onReorder,
}: {
  trip: Trip;
  selectedDay: number;
  onSelectDay: (n: number) => void;
  showMap: boolean;
  expandOnMount?: boolean;
  renderItem: (i: Item, drag?: () => void) => React.ReactNode;
  onAddActivity: (day: number, step: Step) => void;
  onAddStep: () => void;
  onReorder: (day: number, items: Item[]) => void;
}) {
  const c = usePalette();
  const [expanded, setExpanded] = useState<number | undefined>(
    expandOnMount ? selectedDay : undefined,
  );
  const scroll = useRef<{
    scrollTo: (options: { y: number; animated: boolean }) => void;
  } | null>(null);
  const positions = useRef<Record<number, number>>({});
  const count = journeyNights(trip);
  const days = Array.from({ length: count + 1 }, (_, n) => n);
  useEffect(() => {
    if (expanded !== undefined && expanded > count) setExpanded(count);
  }, [count, expanded]);
  const ActivityList =
    Platform.OS === "web" ? DraggableFlatList : NestableDraggableFlatList;
  const open = (n: number) => {
    onSelectDay(n);
    setExpanded(n);
    scroll.current?.scrollTo({
      y: Math.max(0, (positions.current[n] ?? 0) - 70),
      animated: true,
    });
  };
  return (
    <NestableScrollContainer
      ref={(node) => {
        scroll.current = node as unknown as typeof scroll.current;
      }}
      stickyHeaderIndices={[showMap ? 1 : 0]}
      contentContainerStyle={{
        paddingHorizontal: 22,
        paddingBottom: 30,
        gap: 12,
      }}
    >
      {showMap && (
        <View style={{ marginBottom: 6 }}>
          <RouteMap trip={trip} />
        </View>
      )}
      <ScrollView
        horizontal
        style={{ backgroundColor: c.bg, paddingVertical: 8 }}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
      >
        <View
          style={{
            padding: 14,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: c.line,
            backgroundColor: c.card,
          }}
        >
          <CalendarDays size={18} color={c.ink} />
        </View>
        {days.map((n) => {
          const date = trip.startDate ? addDays(trip.startDate, n) : undefined;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`Afficher le jour ${n + 1}`}
              onPress={() => open(n)}
              style={[
                s.chip,
                {
                  borderWidth: 1,
                  borderColor: c.line,
                  backgroundColor: expanded === n ? c.tint : c.card,
                  justifyContent: "center",
                },
              ]}
            >
              <Txt
                style={{
                  fontFamily: "DMB",
                  fontSize: 13,
                  color: expanded === n ? c.accent : c.muted,
                }}
              >
                {date
                  ? new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      timeZone: "UTC",
                    })
                  : `Jour ${n + 1}`}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>
      {days.map((n) => {
        const date = trip.startDate ? addDays(trip.startDate, n) : undefined;
        const step = stepForDay(trip, n);
        const items = activitiesForDay(trip, n);
        const stays = staysForDay(trip, n);
        const isOpen = expanded === n;
        const arrival = step && stepOffset(trip, step.id) === n;
        const summary = items.length
          ? `${items.length} activité${items.length > 1 ? "s" : ""} · ${items[0].title}`
          : !step
            ? n === count
              ? "Dernier jour à planifier"
              : "Nuit libre"
            : n === count
              ? "Jour du retour"
              : arrival
                ? `Arrivée à ${step.name}`
                : "Journée libre";
        return (
          <View
            key={n}
            onLayout={(e) => {
              positions.current[n] = e.nativeEvent.layout.y;
            }}
            style={[
              s.card,
              {
                padding: 0,
                overflow: "hidden",
                backgroundColor: c.card,
                borderColor: isOpen ? c.accent : c.line,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${isOpen ? "Replier" : "Déplier"} le jour ${n + 1}`}
              accessibilityState={{ expanded: isOpen }}
              onPress={() => {
                if (isOpen) setExpanded(undefined);
                else {
                  onSelectDay(n);
                  setExpanded(n);
                }
              }}
              style={[s.row, { padding: 20, minHeight: 108, gap: 18 }]}
            >
              <View style={{ width: 38, alignItems: "center" }}>
                <Txt
                  style={{ fontSize: 10, fontFamily: "DMB", color: c.muted }}
                >
                  {date
                    ? new Date(`${date}T12:00:00Z`)
                        .toLocaleDateString("fr-FR", {
                          weekday: "short",
                          timeZone: "UTC",
                        })
                        .toUpperCase()
                    : "JOUR"}
                </Txt>
                <Txt
                  style={{ fontSize: 24, lineHeight: 30, fontFamily: "DMB" }}
                >
                  {date ? Number(date.slice(-2)) : n + 1}
                </Txt>
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Txt style={s.h3}>{step?.name ?? "Pas encore planifié"}</Txt>
                <Txt numberOfLines={2} style={{ fontSize: 13, color: c.muted }}>
                  {summary}
                </Txt>
                {stays.length > 0 && (
                  <Txt
                    numberOfLines={1}
                    style={{ fontSize: 11, color: c.accent }}
                  >
                    {stays.map((i) => i.title).join(" · ")}
                  </Txt>
                )}
              </View>
              {isOpen ? (
                <ChevronUp size={19} color={c.muted} />
              ) : (
                <ChevronDown size={19} color={c.muted} />
              )}
            </Pressable>
            {isOpen && (
              <View style={{ padding: 16, paddingTop: 0, gap: 12 }}>
                <View
                  style={[
                    s.between,
                    { paddingTop: 14, borderTopWidth: 1, borderColor: c.line },
                  ]}
                >
                  <Txt style={[s.eyebrow, { color: c.muted }]}>
                    {date ? formatDate(date).toUpperCase() : `JOUR ${n + 1}`}
                  </Txt>
                  {step && (
                    <IconButton
                      icon={Plus}
                      label="Ajouter une activité à cette journée"
                      onPress={() => onAddActivity(n, step)}
                    />
                  )}
                </View>
                {stays.map((i) => renderItem(i))}
                {items.length > 0 ? (
                  <>
                    <Txt style={{ color: c.muted, fontSize: 11 }}>
                      Maintenez une activité pour la déplacer.
                    </Txt>
                    <ActivityList
                      data={items}
                      keyExtractor={(i) => i.id}
                      onDragEnd={({ data }) => onReorder(n, data)}
                      scrollEnabled={false}
                      renderItem={({ item, drag }) => (
                        <View style={{ paddingBottom: 10 }}>
                          {renderItem(item, drag)}
                        </View>
                      )}
                    />
                  </>
                ) : (
                  <Empty
                    icon={Sun}
                    title={
                      step ? "Une journée à imaginer" : "Une étape à choisir"
                    }
                    description={
                      step
                        ? "Ajoutez une visite, une balade ou un moment pour ne rien faire."
                        : "Cette journée fait partie du voyage, mais sa destination reste à définir."
                    }
                    action={
                      <Button
                        label={
                          step ? "Ajouter une activité" : "Ajouter une étape"
                        }
                        onPress={() =>
                          step ? onAddActivity(n, step) : onAddStep()
                        }
                        subtle
                      />
                    }
                  />
                )}
              </View>
            )}
          </View>
        );
      })}
    </NestableScrollContainer>
  );
}
