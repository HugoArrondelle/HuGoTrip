import React, { useEffect, useMemo, useRef } from "react";
import { Platform, View } from "react-native";
import { WebView } from "react-native-webview";
import { Trip } from "./model";
import { mapDocument } from "./mapDocument";
import { dark, usePalette } from "./ui";
export function InteractiveMap({
  trip,
  onPoint,
  onStep,
}: {
  trip: Trip;
  onPoint?: (lat: number, lon: number) => void;
  onStep?: (id: string) => void;
  selected?: string;
}) {
  const c = usePalette();
  const ref = useRef<HTMLIFrameElement>(null);
  const html = useMemo(
    () => mapDocument(trip, c === dark, !!onPoint),
    [trip, c, onPoint !== undefined],
  );
  const handler = useRef((raw: string) => {});
  handler.current = (raw) => {
    try {
      const d = JSON.parse(raw);
      if (
        d.type === "point" &&
        Number.isFinite(d.lat) &&
        Number.isFinite(d.lon) &&
        Math.abs(d.lat) <= 90 &&
        Math.abs(d.lon) <= 180
      )
        onPoint?.(d.lat, d.lon);
      if (d.type === "step" && trip.steps.some((s) => s.id === d.id))
        onStep?.(d.id);
    } catch {}
  };
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const listener = (event: MessageEvent) => {
      if (
        event.source === ref.current?.contentWindow &&
        typeof event.data?.hugotrip === "string"
      )
        handler.current(event.data.hugotrip);
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);
  return (
    <View
      style={{
        height: 340,
        borderRadius: 26,
        overflow: "hidden",
        backgroundColor: c.water,
      }}
    >
      {Platform.OS === "web" ? (
        React.createElement("iframe", {
          ref,
          title: "Carte du voyage",
          srcDoc: html,
          style: { width: "100%", height: "100%", border: 0 },
          allow: "",
          sandbox: "allow-scripts allow-same-origin",
        })
      ) : (
        <WebView
          originWhitelist={["*"]}
          source={{ html }}
          scrollEnabled={false}
          onMessage={(e) => handler.current(e.nativeEvent.data)}
          javaScriptEnabled
          style={{ flex: 1, backgroundColor: c.water }}
        />
      )}
    </View>
  );
}
