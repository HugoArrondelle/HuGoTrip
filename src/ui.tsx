import React, { createContext, useContext } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from "react-native";
import { X, Plus } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const light = {
  bg: "#F7F9F8",
  card: "#FFFFFF",
  ink: "#163F44",
  muted: "#70888A",
  line: "#E2EBE9",
  soft: "#EDF4F2",
  accent: "#128B78",
  tint: "#DAF1E9",
  coral: "#BE654D",
  water: "#D8EDEB",
  land: "#F3F1E5",
  shadow: "#163F44",
};
export const dark: typeof light = {
  bg: "#0C1C20",
  card: "#152B30",
  ink: "#ECF5F2",
  muted: "#97B0B1",
  line: "#284247",
  soft: "#1D353A",
  accent: "#60D7B4",
  tint: "#214C43",
  coral: "#F4AA90",
  water: "#173C47",
  land: "#365750",
  shadow: "#000000",
};
export const Theme = createContext(light);
export const usePalette = () => useContext(Theme);
export function Txt({
  children,
  style,
  ...rest
}: React.ComponentProps<typeof Text>) {
  const c = usePalette();
  return (
    <Text
      {...rest}
      style={[
        { color: c.ink, fontFamily: "DM", fontSize: 15, lineHeight: 22 },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Button({
  label,
  onPress,
  icon: Icon = Plus,
  subtle = false,
  danger = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  icon?: any;
  subtle?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const c = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: subtle ? c.soft : danger ? c.coral : c.accent,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
      ]}
    >
      <Icon size={18} color={subtle ? c.ink : c.bg} />
      <Txt style={{ fontFamily: "DMB", color: subtle ? c.ink : c.bg }}>
        {label}
      </Txt>
    </Pressable>
  );
}
export function IconButton({
  icon: Icon,
  onPress,
  label,
  active = false,
}: {
  icon: any;
  onPress: () => void;
  label: string;
  active?: boolean;
}) {
  const c = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: active ? c.tint : c.card,
        opacity: pressed ? 0.6 : 1,
        borderWidth: 1,
        borderColor: c.line,
      })}
    >
      <Icon size={20} color={active ? c.accent : c.ink} />
    </Pressable>
  );
}
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType = "default",
  hint,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: React.ComponentProps<typeof TextInput>["keyboardType"];
  hint?: string;
}) {
  const c = usePalette();
  return (
    <View style={{ gap: 7, marginBottom: 15 }}>
      <Txt style={s.label}>{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === "url" ? "none" : "sentences"}
        style={[
          s.input,
          {
            backgroundColor: c.soft,
            color: c.ink,
            minHeight: multiline ? 88 : 50,
            borderColor: c.line,
            textAlignVertical: multiline ? "top" : "center",
          },
        ]}
      />
      {hint && <Txt style={{ fontSize: 12, color: c.muted }}>{hint}</Txt>}
    </View>
  );
}
export function Sheet({
  title,
  children,
  onClose,
  compact = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  compact?: boolean;
}) {
  const c = usePalette();
  const { width } = useWindowDimensions();
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.scrim}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            width: Math.min(width, 620),
            maxHeight: "92%",
            height: compact ? undefined : "92%",
            backgroundColor: c.card,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
          }}
        >
          <SafeAreaView
            edges={["bottom"]}
            style={{ flex: compact ? undefined : 1, flexShrink: 1 }}
          >
            <View
              style={[
                s.row,
                { padding: 22, borderBottomWidth: 1, borderColor: c.line },
              ]}
            >
              <Txt accessibilityRole="header" style={[s.h2, { flex: 1 }]}>
                {title}
              </Txt>
              <IconButton icon={X} label="Fermer" onPress={onClose} />
            </View>
            <ScrollView
              style={{ flex: compact ? undefined : 1, flexShrink: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
            >
              {children}
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
export function Empty({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: any;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  const c = usePalette();
  return (
    <View
      style={[
        s.card,
        {
          alignItems: "center",
          paddingVertical: 35,
          gap: 12,
          backgroundColor: c.card,
          borderColor: c.line,
        },
      ]}
    >
      <View style={{ backgroundColor: c.tint, padding: 16, borderRadius: 24 }}>
        <Icon color={c.accent} size={26} />
      </View>
      <Txt style={[s.h3, { textAlign: "center" }]}>{title}</Txt>
      <Txt style={{ color: c.muted, textAlign: "center", maxWidth: 290 }}>
        {description}
      </Txt>
      {action}
    </View>
  );
}
export const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  page: { padding: 22, paddingBottom: 36, gap: 20 },
  h1: { fontFamily: "DMB", fontSize: 32, lineHeight: 39, letterSpacing: -1.1 },
  h2: { fontFamily: "DMB", fontSize: 23, lineHeight: 29, letterSpacing: -0.6 },
  h3: { fontFamily: "DMB", fontSize: 18, lineHeight: 24, letterSpacing: -0.3 },
  label: { fontFamily: "DMB", fontSize: 13, lineHeight: 18 },
  eyebrow: {
    fontFamily: "DMB",
    fontSize: 11,
    lineHeight: 18,
    letterSpacing: 2,
  },
  card: { borderRadius: 24, padding: 19, borderWidth: 1 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    minHeight: 48,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontFamily: "DM",
    fontSize: 15,
  },
  scrim: {
    flex: 1,
    backgroundColor: "#00000070",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 30 },
  shadow: {
    shadowColor: "#153A3A",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 2,
  },
});
