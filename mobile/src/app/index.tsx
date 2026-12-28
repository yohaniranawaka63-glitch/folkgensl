import { useState } from "react";
import { ScrollView, Text, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { useAudioPlayer } from "expo-audio";

const API = "http://10.77.192.126:8000";

export default function Home() {
  const [scene, setScene] = useState("");
  const [choices, setChoices] = useState<string[]>([]);
  const [history, setHistory] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const player = useAudioPlayer();

  async function next(choice: string) {
    player.pause();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/story`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history, choice }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      setScene(data.scene);
      setChoices(data.choices);
      setHistory(`${history}\nTheerima: ${choice}\n${data.scene}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  function listen() {
    player.replace({ uri: `${API}/speak?text=${encodeURIComponent(scene)}` });
    player.play();
  }

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Text style={s.title}>FolkGenSL</Text>
      <Text style={s.text}>{scene}</Text>
      {scene ? (
        <Pressable style={s.button} onPress={listen}>
          <Text style={s.buttonText}>🔊 Ahanna</Text>
        </Pressable>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {loading ? (
        <ActivityIndicator size="large" />
      ) : (
        (choices.length ? choices : ["Katha eka patan ganna"]).map((c) => (
          <Pressable key={c} style={s.button} onPress={() => next(c)}>
            <Text style={s.buttonText}>{c}</Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#fff8ee" },
  content: { padding: 24, paddingTop: 64, paddingBottom: 120, gap: 16 },
  title: { fontSize: 28, fontWeight: "bold", color: "#7a2e0e" },
  text: { fontSize: 18, lineHeight: 30, color: "#222" },
  error: { color: "red" },
  button: { backgroundColor: "#7a2e0e", padding: 16, borderRadius: 12 },
  buttonText: { color: "#fff", fontSize: 16 },
});