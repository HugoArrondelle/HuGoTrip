import React from "react";
import { Platform, Pressable, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  GripVertical,
  Plus,
  Sun,
} from "lucide-react-native";
import {
  Trip,
  Step,
  Item,
  addDays,
  formatDate,
  stepOffset,
  totalNights,
  expectedNights,
  activityDay,
} from "./model";
import { Button, Txt, s, usePalette } from "./ui";
export function NightProgress({
  trip,
  detailed,
  onChange,
  onEdit,
}: {
  trip: Trip;
  detailed: boolean;
  onChange: (b: boolean) => void;
  onEdit: () => void;
}) {
  const c = usePalette();
  const planned = totalNights(trip),
    target = expectedNights(trip);
  const left = Math.max(0, target - planned);
  const over = planned > target;
  const counterColor = over
    ? c.bg === "#0C1C20"
      ? "#FF8D8D"
      : "#C9343D"
    : c.accent;
  const fraction = target > 0 ? Math.min(1, planned / target) : 0;
  return (
    <View style={{ gap: 12 }}>
      <View style={[s.between, { flexWrap: "wrap", gap: 12 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Modifier le nombre de nuits prévues"
          onPress={onEdit}
          style={[s.row, { gap: 10 }]}
        >
          <View
            style={{
              width: 62,
              height: 62,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Svg width={62} height={62} style={{ position: "absolute" }}>
              <Circle
                cx={31}
                cy={31}
                r={27}
                stroke={c.line}
                strokeWidth={4}
                fill="none"
              />
              <Circle
                cx={31}
                cy={31}
                r={27}
                stroke={counterColor}
                strokeWidth={4}
                fill="none"
                strokeDasharray={`${fraction * 170} 170`}
                rotation={-90}
                origin="31,31"
              />
            </Svg>
            <Txt
              style={{
                fontFamily: "DMB",
                fontSize: 12,
                color: over ? counterColor : c.ink,
              }}
            >
              {planned}/{target}
            </Txt>
          </View>
          <View>
            <Txt style={[s.label, { color: over ? counterColor : c.ink }]}>
              Nuits prévues
            </Txt>
          </View>
        </Pressable>
        <View
          style={{
            flexDirection: "row",
            backgroundColor: c.soft,
            borderRadius: 24,
            padding: 4,
          }}
        >
          {(["Simple", "Détaillé"] as const).map((label, i) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              onPress={() => onChange(i === 1)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 20,
                backgroundColor:
                  detailed === (i === 1) ? c.card : "transparent",
              }}
            >
              <Txt
                style={{
                  fontSize: 12,
                  fontFamily: "DMB",
                  color: detailed === (i === 1) ? c.ink : c.muted,
                }}
              >
                {label}
              </Txt>
            </Pressable>
          ))}
        </View>
      </View>
      <Txt
        style={{
          fontSize: 11,
          color: over ? counterColor : c.muted,
        }}
      >
        {planned > target
          ? `${planned - target} nuit(s) au-delà de la durée prévue`
          : left
            ? `${left} nuit${left > 1 ? "s" : ""} à planifier`
            : "Toutes les nuits sont planifiées"}
      </Txt>
    </View>
  );
}
export function RouteStep({
  trip,
  step,
  index,
  detailed,
  drag,
  isActive,
  onEdit,
  onNights,
  onMove,
  onAddStay,
  onAddActivity,
  renderItem,
  onEditItem,
}: {
  trip: Trip;
  step: Step;
  index: number;
  detailed: boolean;
  drag: () => void;
  isActive: boolean;
  onEdit: () => void;
  onNights: (n: number) => void;
  onMove: (delta: number) => void;
  onAddStay: () => void;
  onAddActivity: () => void;
  renderItem: (i: Item) => React.ReactNode;
  onEditItem: (i: Item) => void;
}) {
  const c = usePalette(),
    offset = stepOffset(trip, step.id);
  const start = trip.startDate ? addDays(trip.startDate, offset) : undefined;
  const stays = trip.items.filter(
      (i) => i.stepId === step.id && i.kind === "stay",
    ),
    activities = trip.items.filter(
      (i) => i.stepId === step.id && i.kind === "activity",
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
            padding: 17,
            gap: 14,
          },
        ]}
      >
        <View style={[s.row, { gap: 10 }]}>
          <View
            style={{
              width: 29,
              height: 29,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: c.accent,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Txt style={{ color: c.accent, fontFamily: "DMB", fontSize: 12 }}>
              {index + 1}
            </Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Modifier l’étape ${step.name}`}
            onPress={onEdit}
            style={{ flex: 1, gap: 4 }}
          >
            <Txt style={s.h3}>{step.name}</Txt>
            <Txt style={{ fontSize: 11, color: c.muted }}>
              {start
                ? `${formatDate(start, true)} → ${formatDate(addDays(start, step.nights), true)}`
                : `Jour ${offset + 1} → ${offset + step.nights + 1}`}
            </Txt>
          </Pressable>
          <View style={{ alignItems: "center", gap: 0 }}>
            <View style={[s.row, { gap: 8 }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Retirer une nuit à ${step.name}`}
                disabled={step.nights === 0}
                onPress={() => onNights(step.nights - 1)}
                style={{ padding: 7, opacity: step.nights === 0 ? 0.3 : 1 }}
              >
                <Txt style={{ fontSize: 24 }}>−</Txt>
              </Pressable>
              <Txt style={{ fontFamily: "DMB", fontSize: 20 }}>
                {step.nights}
              </Txt>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ajouter une nuit à ${step.name}`}
                disabled={step.nights >= 365}
                onPress={() => onNights(step.nights + 1)}
                style={{ padding: 7 }}
              >
                <Plus color={c.ink} size={18} />
              </Pressable>
            </View>
            <Txt style={{ fontSize: 10, color: c.muted }}>
              {step.nights === 1 ? "nuit" : "nuits"}
            </Txt>
          </View>
        </View>
        {detailed && (
          <View
            style={{
              gap: 12,
              borderTopWidth: 1,
              borderColor: c.line,
              paddingTop: 12,
            }}
          >
            <Txt style={[s.eyebrow, { color: c.muted }]}>LOGEMENTS</Txt>
            {stays.map((i) => renderItem(i))}
            <Button
              label={`Ajouter un logement à ${step.name}`}
              icon={BedDouble}
              onPress={onAddStay}
              subtle
            />
            <Txt style={[s.eyebrow, { color: c.muted }]}>ACTIVITÉS</Txt>
            {activities.length ? (
              activities.map((i) => (
                <Pressable
                  key={i.id}
                  onPress={() => onEditItem(i)}
                  style={[s.row, { paddingVertical: 7 }]}
                >
                  <Sun size={16} color={c.accent} />
                  <Txt style={{ flex: 1, fontSize: 13 }}>{i.title}</Txt>
                  <Txt style={{ fontSize: 11, color: c.muted }}>
                    {i.time || `Jour ${activityDay(trip, i) + 1}`}
                  </Txt>
                </Pressable>
              ))
            ) : (
              <Txt style={{ color: c.muted, fontSize: 12 }}>
                Aucune activité prévue pour cette étape.
              </Txt>
            )}
            <Button
              label={`Ajouter une activité à ${step.name}`}
              icon={Plus}
              onPress={onAddActivity}
              subtle
            />
          </View>
        )}
        <View style={[s.row, { justifyContent: "flex-end", gap: 8 }]}>
          {Platform.OS === "web" && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Monter ${step.name}`}
                onPress={() => onMove(-1)}
                style={{ padding: 6 }}
              >
                <ArrowUp size={15} color={c.muted} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Descendre ${step.name}`}
                onPress={() => onMove(1)}
                style={{ padding: 6 }}
              >
                <ArrowDown size={15} color={c.muted} />
              </Pressable>
            </>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Déplacer ${step.name}`}
            onLongPress={drag}
            delayLongPress={180}
            style={{ padding: 6 }}
          >
            <GripVertical size={18} color={c.muted} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
