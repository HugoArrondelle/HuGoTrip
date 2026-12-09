import React from "react";
import { Image, Modal, Platform, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { Share2, X } from "lucide-react-native";
import { Attachment } from "./model";
import { IconButton, Txt, s, usePalette } from "./ui";

export function DocumentViewer({
  document,
  onClose,
  onShare,
}: {
  document: Attachment;
  onClose: () => void;
  onShare: () => void;
}) {
  const c = usePalette();
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <View style={[s.row, { padding: 18 }]}>
          <IconButton icon={X} label="Fermer le document" onPress={onClose} />
          <Txt numberOfLines={2} style={[s.label, { flex: 1 }]}>
            {document.name}
          </Txt>
          <IconButton
            icon={Share2}
            label="Partager ce document"
            onPress={onShare}
          />
        </View>
        <View style={{ flex: 1 }}>
          {document.mime.startsWith("image/") ? (
            <Image
              source={{ uri: document.uri }}
              resizeMode="contain"
              style={{ width: "100%", height: "100%" }}
            />
          ) : document.mime === "application/pdf" ? (
            Platform.OS === "web" ? (
              React.createElement("iframe", {
                title: document.name,
                src: document.uri,
                sandbox: "",
                style: { width: "100%", height: "100%", border: 0 },
              })
            ) : (
              <WebView
                source={{ uri: document.uri }}
                allowingReadAccessToURL={document.uri}
                javaScriptEnabled={false}
                originWhitelist={["file://*"]}
                onShouldStartLoadWithRequest={(request) =>
                  request.url.startsWith("file://") ||
                  request.url === "about:blank"
                }
                startInLoadingState
              />
            )
          ) : (
            <View style={{ padding: 25 }}>
              <Txt>Ce fichier peut être consulté avec le menu de partage.</Txt>
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
