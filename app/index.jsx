import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  PanResponder,
  ScrollView,
  Modal,
  StatusBar,
  Animated,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import * as Clipboard from "expo-clipboard";

const SERVER_URL = "http://10.244.239.215:5000";



const LANGUAGES = [
  { label: "🇬🇧 English",    value: "english",    googleCode: "en" },
  { label: "🇮🇳 Hindi",      value: "hindi",      googleCode: "hi" },
  { label: "🇮🇳 Bengali",    value: "bengali",    googleCode: "bn" },
  { label: "🇮🇳 Assamese",   value: "assamese",   googleCode: "as" },
  { label: "🇮🇳 Tamil",      value: "tamil",      googleCode: "ta" },
  { label: "🇮🇳 Telugu",     value: "telugu",     googleCode: "te" },
  { label: "🇮🇳 Marathi",    value: "marathi",    googleCode: "mr" },
  { label: "🇮🇳 Urdu",       value: "urdu",       googleCode: "ur" },
  { label: "🇮🇳 Gujarati",   value: "gujarati",   googleCode: "gu" },
  { label: "🇮🇳 Kannada",    value: "kannada",    googleCode: "kn" },
  { label: "🇮🇳 Malayalam",  value: "malayalam",  googleCode: "ml" },
  { label: "🇮🇳 Punjabi",    value: "punjabi",    googleCode: "pa" },
  { label: "🇪🇸 Spanish",    value: "spanish",    googleCode: "es" },
  { label: "🇫🇷 French",     value: "french",     googleCode: "fr" },
  { label: "🇩🇪 German",     value: "german",     googleCode: "de" },
  { label: "🇨🇳 Chinese",    value: "chinese",    googleCode: "zh" },
  { label: "🇯🇵 Japanese",   value: "japanese",   googleCode: "ja" },
  { label: "🇰🇷 Korean",     value: "korean",     googleCode: "ko" },
  { label: "🇸🇦 Arabic",     value: "arabic",     googleCode: "ar" },
  { label: "🇷🇺 Russian",    value: "russian",    googleCode: "ru" },
  { label: "🇵🇹 Portuguese", value: "portuguese", googleCode: "pt" },
  { label: "🇮🇹 Italian",    value: "italian",    googleCode: "it" },
  { label: "🇹🇷 Turkish",    value: "turkish",    googleCode: "tr" },
  { label: "🇳🇱 Dutch",      value: "dutch",      googleCode: "nl" },
  { label: "🇵🇱 Polish",     value: "polish",     googleCode: "pl" },
];

export default function Home() {

  const [fromLang, setFromLang]               = useState("english");
  const [toLang, setToLang]                   = useState("assamese");
  const [customText, setCustomText]           = useState("");
  const [translatedText, setTranslatedText]   = useState("");
  const [isTranslating, setIsTranslating]     = useState(false);
  const [translationSource, setTranslationSource] = useState(""); 
  const [copied, setCopied]                   = useState(false);

  const [cameraVisible, setCameraVisible]     = useState(false);
  const [capturedPhoto, setCapturedPhoto]     = useState(null);
  const [containerLayout, setContainerLayout] = useState(null);
  const [isProcessing, setIsProcessing]       = useState(false);

  
  const [ocrLines, setOcrLines]               = useState([]);
  const [selectedLines, setSelectedLines]     = useState([]);
  const [showOcrModal, setShowOcrModal]       = useState(false);
  const [ocrConfidence, setOcrConfidence]     = useState(null);
  const [ocrMode, setOcrMode]                 = useState(null);

  
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

 
  const startPointRef   = useRef(null);
  const selectionRef    = useRef(null);
  const [, forceUpdate] = useState(0);
  const cameraRef       = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    requestPermission();
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (isTranslating) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.93, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 500, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isTranslating]);

 

  const getSelectedText = () =>
    ocrLines.filter((_, i) => selectedLines.includes(i)).join(" ");

  const toggleLine = (index) =>
    setSelectedLines((prev) =>
      prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index].sort((a, b) => a - b)
    );

  const selectAll = () => setSelectedLines(ocrLines.map((_, i) => i));
  const clearAll  = () => setSelectedLines([]);

  const getLangLabel = (val) =>
    LANGUAGES.find((l) => l.value === val)?.label ?? val;

  const getGoogleCode = (val) =>
    LANGUAGES.find((l) => l.value === val)?.googleCode ?? "en";

 

  const handleCopy = async () => {
    if (!translatedText) return;
    await Clipboard.setStringAsync(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

 

  const translateText = async (inputText) => {
    if (!inputText?.trim()) {
      Alert.alert("No text", "Please type or scan text first.");
      return;
    }
    setIsTranslating(true);
    setTranslatedText("");
    setTranslationSource("");

   
    try {
      const res = await fetch(
        "https://language-translator1.onrender.com/translate",
        {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text:     inputText,
            source:   fromLang,
            language: toLang,
          }),
        }
      );
      const data = await res.json();

      if (
        data.translated &&
        data.translated !== "Translation failed" &&
        data.translated !== inputText  
      ) {
        setTranslatedText(data.translated);
        setTranslationSource("primary");
        setIsTranslating(false);
        return;
      }
    } catch {
      
    }

    
    try {
      const fromCode = getGoogleCode(fromLang);
      const toCode   = getGoogleCode(toLang);
      const encoded  = encodeURIComponent(inputText);

      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${fromCode}&tl=${toCode}&dt=t&q=${encoded}`
      );
      const data = await res.json();

     
      const result = data[0]
        .map((chunk) => chunk[0])
        .filter(Boolean)
        .join("");

      if (result) {
        setTranslatedText(result);
        setTranslationSource("fallback");
      } else {
        setTranslatedText("Translation failed");
      }
    } catch {
      setTranslatedText("Error occurred — check internet connection");
    } finally {
      setIsTranslating(false);
    }
  };


  const capturePhoto = async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({
      quality: 1, skipProcessing: false,
    });
    setCapturedPhoto({ uri: photo.uri, width: photo.width, height: photo.height });
    selectionRef.current = null;
    setCameraVisible(false);
    forceUpdate((n) => n + 1);
  };



  const selectionPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        startPointRef.current = { x: locationX, y: locationY };
        selectionRef.current  = { x: locationX, y: locationY, width: 0, height: 0 };
        forceUpdate((n) => n + 1);
      },
      onPanResponderMove: (evt, { dx, dy }) => {
        const start = startPointRef.current;
        if (!start) return;
        selectionRef.current = {
          x: dx < 0 ? start.x + dx : start.x,
          y: dy < 0 ? start.y + dy : start.y,
          width: Math.abs(dx), height: Math.abs(dy),
        };
        forceUpdate((n) => n + 1);
      },
      onPanResponderRelease: () => forceUpdate((n) => n + 1),
    })
  ).current;

 

  const getImageDisplayBounds = () => {
    if (!containerLayout || !capturedPhoto) return null;
    const { width: cw, height: ch } = containerLayout;
    const { width: iw, height: ih } = capturedPhoto;
    const ca = cw / ch, ia = iw / ih;
    let displayWidth, displayHeight, offsetX, offsetY;
    if (ia > ca) {
      displayWidth = cw; displayHeight = cw / ia;
      offsetX = 0; offsetY = (ch - displayHeight) / 2;
    } else {
      displayHeight = ch; displayWidth = ch * ia;
      offsetX = (cw - displayWidth) / 2; offsetY = 0;
    }
    return {
      offsetX, offsetY, displayWidth, displayHeight,
      scaleX: iw / displayWidth,
      scaleY: ih / displayHeight,
    };
  };


  const processSelection = async () => {
    const sel = selectionRef.current;
    if (!sel || sel.width < 10 || sel.height < 10) {
      Alert.alert("No region selected", "Draw a box over the text you want to scan.");
      return;
    }
    const bounds = getImageDisplayBounds();
    if (!bounds) return;
    const { offsetX, offsetY, displayWidth, displayHeight, scaleX, scaleY } = bounds;
    const PAD  = 10;
    const selX = Math.max(0, sel.x - offsetX - PAD);
    const selY = Math.max(0, sel.y - offsetY - PAD);
    const selW = Math.min(sel.width  + PAD * 2, displayWidth  - selX);
    const selH = Math.min(sel.height + PAD * 2, displayHeight - selY);
    const cropX = Math.round(selX * scaleX);
    const cropY = Math.round(selY * scaleY);
    const cropW = Math.round(selW * scaleX);
    const cropH = Math.round(selH * scaleY);
    if (cropW < 5 || cropH < 5) {
      Alert.alert("Too small", "Select a larger area.");
      return;
    }

    setIsProcessing(true);
    try {
      const cropped = await ImageManipulator.manipulateAsync(
        capturedPhoto.uri,
        [{ crop: { originX: cropX, originY: cropY, width: cropW, height: cropH } }],
        { compress: 1, format: ImageManipulator.SaveFormat.PNG }
      );
      const formData = new FormData();
      formData.append("image", { uri: cropped.uri, name: "cropped.png", type: "image/png" });

      const response = await fetch(`${SERVER_URL}/ocr`, { method: "POST", body: formData });
      const raw      = await response.text();
      let data;
      try { data = JSON.parse(raw); }
      catch { Alert.alert("Server Error", raw.substring(0, 200)); return; }

      if (data.success) {
        const extracted = data.text?.trim() || "";
        if (!extracted) {
          Alert.alert("No text detected", "Try a larger or clearer area.");
          return;
        }
        const lines = extracted.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
        setOcrLines(lines);
        setSelectedLines(lines.map((_, i) => i));
        setCustomText(extracted);
        setOcrConfidence(data.avg_confidence ?? null);
        setOcrMode(data.mode ?? null);
        setTranslatedText("");
        setCapturedPhoto(null);
        selectionRef.current = null;
        setShowOcrModal(true);
      } else {
        Alert.alert("OCR Failed", data.error || "Unknown error");
      }
    } catch {
      Alert.alert("Network Error", "Check IP / WiFi / Server");
    } finally {
      setIsProcessing(false);
    }
  };

  

  const renderOcrModal = () => (
    <Modal
      visible={showOcrModal}
      animationType="slide"
      transparent
      onRequestClose={() => setShowOcrModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>

          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Text</Text>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowOcrModal(false)}>
              <Ionicons name="close" size={16} color="white" />
            </TouchableOpacity>
          </View>

          <View style={styles.badgeRow}>
            {ocrConfidence !== null && (
              <View style={styles.badge}>
                <Ionicons name="speedometer-outline" size={11} color="#a5b4fc" />
                <Text style={styles.badgeText}> {Math.round(ocrConfidence * 100)}% confidence</Text>
              </View>
            )}
            {ocrMode && (
              <View style={[styles.badge, {
                backgroundColor: ocrMode === "handwritten"
                  ? "rgba(245,158,11,0.2)" : "rgba(16,185,129,0.2)"
              }]}>
                <Text style={[styles.badgeText, {
                  color: ocrMode === "handwritten" ? "#fbbf24" : "#34d399"
                }]}>
                  {ocrMode === "handwritten" ? "✍️ Handwritten" : "🖨 Printed"}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.accuracyNote}>
            <Ionicons name="information-circle-outline" size={13} color="#f59e0b" />
            <Text style={styles.accuracyNoteText}>
              Best accuracy on{" "}
              <Text style={{ color: "#fbbf24", fontWeight: "700" }}>printed / typed text.</Text>
              {" "}Handwritten text may have lower accuracy.
            </Text>
          </View>

          <View style={styles.chipRow}>
            <TouchableOpacity style={styles.chip} onPress={selectAll}>
              <Ionicons name="checkmark-done" size={12} color="white" />
              <Text style={styles.chipText}> All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.chip, { backgroundColor: "#1f2937" }]} onPress={clearAll}>
              <Ionicons name="close" size={12} color="#9ca3af" />
              <Text style={[styles.chipText, { color: "#9ca3af" }]}> Clear</Text>
            </TouchableOpacity>
            <Text style={styles.selectionCount}>
              {selectedLines.length}/{ocrLines.length} lines
            </Text>
          </View>

          <ScrollView style={styles.lineList} showsVerticalScrollIndicator={false}>
            {ocrLines.map((line, index) => {
              const isSelected = selectedLines.includes(index);
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.lineItem, isSelected && styles.lineItemSelected]}
                  onPress={() => toggleLine(index)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.lineCheckDot, isSelected && styles.lineCheckDotActive]}>
                    {isSelected && <Ionicons name="checkmark" size={11} color="white" />}
                  </View>
                  <Text style={[styles.lineText, !isSelected && styles.lineTextDimmed]}>
                    {line}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.divider} />

          <Text style={styles.previewLabel}>EDIT BEFORE TRANSLATING</Text>
          <TextInput
            style={styles.editInput}
            value={selectedLines.length > 0 ? getSelectedText() : customText}
            onChangeText={(val) => { setCustomText(val); setSelectedLines([]); }}
            multiline
            placeholder="Selected text appears here..."
            placeholderTextColor="#374151"
          />

          <TouchableOpacity
            style={[
              styles.translateBtn,
              (!getSelectedText() && !customText.trim()) && { opacity: 0.4 },
            ]}
            onPress={() => {
              const text = selectedLines.length > 0 ? getSelectedText() : customText;
              setShowOcrModal(false);
              translateText(text);
            }}
            disabled={!getSelectedText() && !customText.trim()}
          >
            <Ionicons name="language" size={16} color="white" />
            <Text style={styles.translateBtnText}>  Translate Selected</Text>
          </TouchableOpacity>

        </View>
      </View>
    </Modal>
  );

  

  if (capturedPhoto) {
    const sel = selectionRef.current;
    return (
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        <StatusBar barStyle="light-content" />
        <View style={styles.selectionHeader}>
          <Text style={styles.selectionHint}>✏️ Draw a box over the text to scan</Text>
        </View>
        <View
          style={{ flex: 1 }}
          onLayout={(e) => setContainerLayout(e.nativeEvent.layout)}
          {...selectionPanResponder.panHandlers}
        >
          <Image source={{ uri: capturedPhoto.uri }} style={{ flex: 1 }} resizeMode="contain" />
          {sel && sel.width > 0 && sel.height > 0 && (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: sel.x, top: sel.y,
                width: sel.width, height: sel.height,
                borderWidth: 2, borderColor: "#f59e0b",
                backgroundColor: "rgba(245,158,11,0.08)",
              }}
            >
              {[{ top: -5, left: -5 }, { top: -5, right: -5 },
                { bottom: -5, left: -5 }, { bottom: -5, right: -5 }].map((pos, i) => (
                <View key={i} style={{
                  position: "absolute", width: 12, height: 12,
                  borderRadius: 2, backgroundColor: "#f59e0b", ...pos,
                }} />
              ))}
            </View>
          )}
          {isProcessing && (
            <View style={styles.processingOverlay}>
              <View style={styles.processingCard}>
                <Text style={styles.processingText}>Scanning...</Text>
                <Text style={styles.processingSubText}>Running OCR pipeline</Text>
              </View>
            </View>
          )}
        </View>
        <View style={styles.selectionActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: "#1f2937", marginRight: 8 }]}
            onPress={() => { setCapturedPhoto(null); selectionRef.current = null; }}
            disabled={isProcessing}
          >
            <Ionicons name="camera-reverse-outline" size={18} color="#9ca3af" />
            <Text style={[styles.actionBtnText, { color: "#9ca3af" }]}>  Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { opacity: isProcessing ? 0.5 : 1 }]}
            onPress={processSelection}
            disabled={isProcessing}
          >
            <Ionicons name="scan-outline" size={18} color="white" />
            <Text style={styles.actionBtnText}>
              {isProcessing ? "  Scanning..." : "  Scan Region"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  

  if (cameraVisible) {
    if (!permission) return <Text>Requesting permission...</Text>;
    if (!permission.granted) {
      return (
        <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
          <Text style={{ color: "white", marginBottom: 12 }}>Camera permission required</Text>
          <TouchableOpacity style={styles.actionBtn} onPress={requestPermission}>
            <Text style={styles.actionBtnText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={{ flex: 1 }}>
        <StatusBar barStyle="light-content" />
        <CameraView style={{ flex: 1 }} ref={cameraRef} facing="back" />
        <View style={styles.cameraOverlay}>
          <View style={styles.cameraGuideOuter}>
            <View style={styles.cameraGuideInner} />
          </View>
          <Text style={styles.cameraGuideText}>Point at text to scan</Text>
          <TouchableOpacity style={styles.captureBtn} onPress={capturePhoto}>
            <View style={styles.captureBtnInner} />
          </TouchableOpacity>
          <TouchableOpacity style={{ marginTop: 16 }} onPress={() => setCameraVisible(false)}>
            <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 15 }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }


  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#0a0a0f" }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar barStyle="light-content" />
      {renderOcrModal()}

      <View style={styles.bgGlow1} />
      <View style={styles.bgGlow2} />

      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

        
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="language" size={20} color="#818cf8" />
          </View>
          <View>
            <Text style={styles.title}>Translator</Text>
            <Text style={styles.subtitle}>Scan · Detect · Translate</Text>
          </View>
        </View>

       
        <View style={styles.noteBanner}>
          <Ionicons name="information-circle" size={15} color="#f59e0b" />
          <Text style={styles.noteText}>
            <Text style={{ fontWeight: "700", color: "#fbbf24" }}>Note: </Text>
            Best accuracy on printed / typed text.
            Handwritten text may have lower accuracy.
          </Text>
        </View>

        
        <View style={styles.card}>
          <Text style={styles.cardLabel}>INPUT TEXT</Text>
          <TextInput
            style={styles.input}
            placeholder="Type text to translate..."
            placeholderTextColor="#374151"
            value={customText}
            onChangeText={setCustomText}
            multiline
          />
        </View>

        <View style={styles.langCard}>
          <View style={styles.langCol}>
            <Text style={styles.langLabel}>FROM</Text>
            <View style={styles.pickerWrap}>
              <Picker
                selectedValue={fromLang}
                onValueChange={setFromLang}
                style={styles.picker}
                dropdownIconColor="#818cf8"
                mode="dropdown"
              >
                {LANGUAGES.map((l) => (
                  <Picker.Item
                    key={l.value}
                    label={l.label}
                    value={l.value}
                    color="#ffffff"
                    style={styles.pickerItemStyle}
                  />
                ))}
              </Picker>
            </View>
          </View>

          <TouchableOpacity
            style={styles.swapBtn}
            onPress={() => { const t = fromLang; setFromLang(toLang); setToLang(t); }}
          >
            <Ionicons name="swap-horizontal" size={20} color="#818cf8" />
          </TouchableOpacity>

          <View style={styles.langCol}>
            <Text style={styles.langLabel}>TO</Text>
            <View style={styles.pickerWrap}>
              <Picker
                selectedValue={toLang}
                onValueChange={setToLang}
                style={styles.picker}
                dropdownIconColor="#818cf8"
                mode="dropdown"
              >
                {LANGUAGES.map((l) => (
                  <Picker.Item
                    key={l.value}
                    label={l.label}
                    value={l.value}
                    color="#ffffff"
                    style={styles.pickerItemStyle}
                  />
                ))}
              </Picker>
            </View>
          </View>
        </View>

        
        <View style={styles.btnRow}>
          <Animated.View style={{ flex: 1, transform: [{ scale: pulseAnim }] }}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => translateText(customText)}
              disabled={isTranslating}
            >
              <Ionicons name="language-outline" size={18} color="white" />
              <Text style={styles.primaryBtnText}>
                {" "}{isTranslating ? "Translating..." : "Translate"}
              </Text>
            </TouchableOpacity>
          </Animated.View>
          <TouchableOpacity style={styles.scanIconBtn} onPress={() => setCameraVisible(true)}>
            <Ionicons name="camera-outline" size={22} color="#818cf8" />
          </TouchableOpacity>
        </View>

        
        {ocrLines.length > 0 && (
          <TouchableOpacity style={styles.reSelectBtn} onPress={() => setShowOcrModal(true)}>
            <Ionicons name="list-outline" size={15} color="#34d399" />
            <Text style={styles.reSelectText}> Re-select OCR text ({ocrLines.length} lines)</Text>
          </TouchableOpacity>
        )}

        
        {isTranslating && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.cardLabel}>TRANSLATING</Text>
              <View style={styles.loadingDots}>
                {[0, 1, 2].map((i) => (
                  <View key={i} style={[styles.dot, { opacity: 0.3 + i * 0.25 }]} />
                ))}
              </View>
            </View>
          </View>
        )}

       
        {!isTranslating && translatedText !== "" && (
          <View style={styles.resultCard}>

           
            <View style={styles.resultHeader}>
              <View>
                <Text style={styles.cardLabel}>TRANSLATION</Text>
                <Text style={styles.resultLangLine}>
                  {getLangLabel(fromLang)} → {getLangLabel(toLang)}
                </Text>
              </View>

             
              <View style={styles.resultActions}>
                <TouchableOpacity style={styles.copyBtn} onPress={handleCopy}>
                  <Ionicons
                    name={copied ? "checkmark-done-outline" : "copy-outline"}
                    size={14}
                    color={copied ? "#34d399" : "#a5b4fc"}
                  />
                  <Text style={[styles.copyBtnText, copied && { color: "#34d399" }]}>
                    {" "}{copied ? "Copied!" : "Copy"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.clearBtn}
                  onPress={() => {
                    setTranslatedText("");
                    setCustomText("");
                    setOcrLines([]);
                    setSelectedLines([]);
                    setTranslationSource("");
                  }}
                >
                  <Ionicons name="close" size={13} color="#6b7280" />
                </TouchableOpacity>
              </View>
            </View>

            
            {translationSource === "fallback" && (
              <View style={styles.fallbackBadge}>
                <Ionicons name="globe-outline" size={11} color="#34d399" />
                <Text style={styles.fallbackText}> via Google Translate</Text>
              </View>
            )}

            <View style={styles.resultDivider} />
            <Text style={styles.resultText}>{translatedText}</Text>
          </View>
        )}

      </Animated.View>
    </ScrollView>
  );
}



const styles = StyleSheet.create({
  container: {
    flexGrow: 1, padding: 20,
    paddingTop: 58, paddingBottom: 50,
  },
  bgGlow1: {
    position: "absolute", width: 320, height: 320,
    borderRadius: 160, backgroundColor: "rgba(99,102,241,0.07)",
    top: -80, left: -80,
  },
  bgGlow2: {
    position: "absolute", width: 260, height: 260,
    borderRadius: 130, backgroundColor: "rgba(139,92,246,0.05)",
    top: 220, right: -70,
  },
  header: {
    flexDirection: "row", alignItems: "center",
    marginBottom: 18, gap: 12,
  },
  headerIcon: {
    width: 44, height: 44, borderRadius: 13,
    backgroundColor: "rgba(99,102,241,0.12)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(99,102,241,0.2)",
  },
  title: {
    fontSize: 26, color: "white",
    fontWeight: "800", letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 11, color: "#374151",
    letterSpacing: 2, textTransform: "uppercase", marginTop: 1,
  },
  noteBanner: {
    flexDirection: "row", alignItems: "flex-start",
    backgroundColor: "rgba(245,158,11,0.07)",
    borderWidth: 1, borderColor: "rgba(245,158,11,0.18)",
    borderRadius: 10, padding: 10, marginBottom: 16, gap: 8,
  },
  noteText: {
    color: "#9ca3af", fontSize: 12, flex: 1, lineHeight: 18,
  },
  card: {
    backgroundColor: "#111118", borderRadius: 16,
    padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: "#1a1a28",
  },
  cardLabel: {
    color: "#2d2d44", fontSize: 9, fontWeight: "700",
    letterSpacing: 1.8, textTransform: "uppercase", marginBottom: 8,
  },
  input: {
    color: "white", fontSize: 15,
    minHeight: 80, textAlignVertical: "top", lineHeight: 22,
  },
  langCard: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#111118", borderRadius: 16,
    padding: 12, marginBottom: 12,
    borderWidth: 1, borderColor: "#1a1a28",
  },
  langCol: { flex: 1 },
  langLabel: {
    color: "#2d2d44", fontSize: 9, fontWeight: "700",
    letterSpacing: 1.8, textTransform: "uppercase",
    marginBottom: 4, paddingLeft: 6,
  },
  pickerWrap: {
    backgroundColor: "#0d0d16", borderRadius: 8,
    overflow: "hidden", borderWidth: 1, borderColor: "#1a1a28",
  },
  picker: {
    color: "#ffffff", height: 48, backgroundColor: "transparent",
  },
  pickerItemStyle: {
    backgroundColor: "#0d0d16", color: "#ffffff", fontSize: 13,
  },
  swapBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "rgba(99,102,241,0.1)",
    alignItems: "center", justifyContent: "center",
    marginHorizontal: 8,
    borderWidth: 1, borderColor: "rgba(99,102,241,0.18)",
  },
  btnRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  primaryBtn: {
    backgroundColor: "#4f46e5", paddingVertical: 14,
    borderRadius: 14, alignItems: "center",
    flexDirection: "row", justifyContent: "center",
  },
  primaryBtnText: { color: "white", fontSize: 15, fontWeight: "700" },
  scanIconBtn: {
    width: 50, backgroundColor: "rgba(99,102,241,0.08)",
    borderRadius: 14, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(99,102,241,0.18)",
  },
  reSelectBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    paddingVertical: 10, borderRadius: 12,
    backgroundColor: "rgba(52,211,153,0.05)",
    borderWidth: 1, borderColor: "rgba(52,211,153,0.12)", marginBottom: 12,
  },
  reSelectText: { color: "#34d399", fontSize: 13, fontWeight: "600" },
  resultCard: {
    backgroundColor: "#111118", borderRadius: 16,
    padding: 16, marginTop: 4,
    borderWidth: 1, borderColor: "#1a1a28",
  },
  resultHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start",
  },
  resultLangLine: { color: "#374151", fontSize: 11, marginTop: 3 },

  resultActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  copyBtn: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "rgba(99,102,241,0.1)",
    paddingVertical: 5, paddingHorizontal: 10,
    borderRadius: 8, borderWidth: 1,
    borderColor: "rgba(99,102,241,0.2)",
  },
  copyBtnText: { color: "#a5b4fc", fontSize: 12, fontWeight: "600" },
  clearBtn: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: "#1a1a28",
    alignItems: "center", justifyContent: "center",
  },

  fallbackBadge: {
    flexDirection: "row", alignItems: "center",
    marginTop: 6, alignSelf: "flex-start",
    backgroundColor: "rgba(52,211,153,0.08)",
    paddingVertical: 3, paddingHorizontal: 8,
    borderRadius: 6, borderWidth: 1,
    borderColor: "rgba(52,211,153,0.15)",
  },
  fallbackText: { color: "#34d399", fontSize: 10, fontWeight: "600" },

  resultDivider: { height: 1, backgroundColor: "#1a1a28", marginVertical: 12 },
  resultText: { fontSize: 20, color: "white", fontWeight: "500", lineHeight: 30 },
  loadingDots: { flexDirection: "row", gap: 5, alignItems: "center" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4f46e5" },

 
  cameraOverlay: {
    position: "absolute", bottom: 50, width: "100%", alignItems: "center",
  },
  cameraGuideOuter: {
    width: 280, height: 150, borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)", borderRadius: 10,
    marginBottom: 14, alignItems: "center", justifyContent: "center",
  },
  cameraGuideInner: {
    width: 268, height: 138, borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)", borderRadius: 8,
  },
  cameraGuideText: {
    color: "rgba(255,255,255,0.4)", fontSize: 11,
    letterSpacing: 2, textTransform: "uppercase", marginBottom: 22,
  },
  captureBtn: {
    width: 70, height: 70, borderRadius: 35,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "rgba(255,255,255,0.35)",
  },
  captureBtnInner: { width: 52, height: 52, borderRadius: 26, backgroundColor: "white" },

  
  selectionHeader: {
    backgroundColor: "#0a0a0f", paddingTop: 52,
    paddingBottom: 14, paddingHorizontal: 20,
    borderBottomWidth: 1, borderBottomColor: "#1a1a28",
  },
  selectionHint: { color: "#6b7280", textAlign: "center", fontSize: 13 },
  selectionActions: {
    flexDirection: "row", padding: 16, paddingBottom: 38,
    backgroundColor: "#0a0a0f",
    borderTopWidth: 1, borderTopColor: "#1a1a28",
  },
  actionBtn: {
    flex: 1, flexDirection: "row", backgroundColor: "#4f46e5",
    padding: 14, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },
  actionBtnText: { color: "white", fontSize: 15, fontWeight: "600" },
  processingOverlay: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(0,0,0,0.78)",
    justifyContent: "center", alignItems: "center",
  },
  processingCard: {
    backgroundColor: "#111118", borderRadius: 16, padding: 24,
    alignItems: "center", borderWidth: 1, borderColor: "#1a1a28", minWidth: 180,
  },
  processingText: { color: "white", fontSize: 17, fontWeight: "700", marginBottom: 4 },
  processingSubText: { color: "#374151", fontSize: 12 },

  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#0d0d14", borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingTop: 10, maxHeight: "90%",
    borderTopWidth: 1, borderColor: "#1a1a28",
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: "#1f2937", alignSelf: "center", marginBottom: 14,
  },
  modalHeader: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 12,
  },
  modalTitle: { color: "white", fontSize: 17, fontWeight: "700", letterSpacing: -0.3 },
  modalCloseBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "#1f2937", alignItems: "center", justifyContent: "center",
  },
  badgeRow: { flexDirection: "row", gap: 8, marginBottom: 10, flexWrap: "wrap" },
  badge: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "rgba(99,102,241,0.12)",
    paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20,
  },
  badgeText: { color: "#a5b4fc", fontSize: 11, fontWeight: "600" },
  accuracyNote: {
    flexDirection: "row", alignItems: "flex-start",
    backgroundColor: "rgba(245,158,11,0.07)", borderRadius: 8,
    padding: 8, marginBottom: 12, gap: 6,
    borderWidth: 1, borderColor: "rgba(245,158,11,0.14)",
  },
  accuracyNoteText: { color: "#6b7280", fontSize: 11, flex: 1, lineHeight: 16 },
  chipRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  chip: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#4f46e5",
    paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8,
  },
  chipText: { color: "white", fontSize: 12, fontWeight: "600" },
  selectionCount: { color: "#2d2d44", fontSize: 12, marginLeft: "auto" },
  lineList: { maxHeight: 190, marginBottom: 8 },
  lineItem: {
    flexDirection: "row", alignItems: "flex-start", padding: 10,
    borderRadius: 10, marginBottom: 4, backgroundColor: "#111118",
    borderWidth: 1, borderColor: "transparent",
  },
  lineItemSelected: {
    backgroundColor: "rgba(79,70,229,0.1)", borderColor: "rgba(79,70,229,0.25)",
  },
  lineCheckDot: {
    width: 18, height: 18, borderRadius: 5, borderWidth: 1.5,
    borderColor: "#2d2d44", marginRight: 10, marginTop: 1,
    alignItems: "center", justifyContent: "center",
  },
  lineCheckDotActive: { backgroundColor: "#4f46e5", borderColor: "#4f46e5" },
  lineText: { color: "white", fontSize: 14, flex: 1, lineHeight: 20 },
  lineTextDimmed: { color: "#2d2d44" },
  divider: { height: 1, backgroundColor: "#141420", marginVertical: 12 },
  previewLabel: {
    color: "#2d2d44", fontSize: 9, fontWeight: "700",
    letterSpacing: 1.8, textTransform: "uppercase", marginBottom: 8,
  },
  editInput: {
    backgroundColor: "#111118", borderRadius: 10, padding: 12,
    color: "white", fontSize: 14, minHeight: 65, textAlignVertical: "top",
    borderWidth: 1, borderColor: "#1a1a28", marginBottom: 12, lineHeight: 20,
  },
  translateBtn: {
    flexDirection: "row", backgroundColor: "#4f46e5",
    padding: 14, borderRadius: 12,
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  translateBtnText: { color: "white", fontSize: 15, fontWeight: "700" },
});