import { useState, useEffect } from "react";
import { ScrollView, Text, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { useAudioPlayer } from "expo-audio";

const API = "http://10.77.192.126:8000";

type Story = { id: string; title: string };

export default function Home() {
  const [stories, setStories] = useState<Story[]>([]);
  const [storyId, setStoryId] = useState("");
  const [scene, setScene] = useState("");
  const [choices, setChoices] = useState<string[]>([]);
  const [history, setHistory] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const player = useAudioPlayer();

  async function loadStories() {
    setError("");
    try {
      const res = await fetch(`${API}/stories`);
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      setStories(await res.json());
    } catch (e) {
      setError(String(e));
    }
  }

  useEffect(() => {
    loadStories();
  }, []);

  async function next(choice: string) {
    player.pause();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/story`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story_id: storyId, history, choice }),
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

  function back() {
    player.pause();
    setStoryId("");
    setScene("");
    setChoices([]);
    setHistory("");
    setError("");
    loadStories();
  }

  const button = (key: string, label: string, onPress: () => void) => (
    <Pressable key={key} style={s.button} onPress={onPress}>
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Text style={s.title}>FolkGenSL</Text>
      {error ? <Text style={s.error}>{error}</Text> : null}

      {!storyId ? (
        <>
          <Text style={s.text}>කතාවක් තෝරන්න</Text>
          {stories.map((st) => button(st.id, st.title, () => setStoryId(st.id)))}
          {button("reload", "↻ ආයෙ load කරන්න", loadStories)}
        </>
      ) : (
        <>
          {loading ? null : button("back", "← ආපසු", back)}
          <Text style={s.text}>{scene}</Text>
          {scene ? button("listen", "🔊 අහන්න", listen) : null}
          {loading ? (
            <ActivityIndicator size="large" />
          ) : (
            (choices.length ? choices : ["කතාව පටන් ගන්න"]).map((c) =>
              button(c, c, () => next(c))
            )
          )}
        </>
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