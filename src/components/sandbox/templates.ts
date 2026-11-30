/** Starter code for each sandbox mode (also what Reset restores). */

export const WEB_TEMPLATE = {
  html: `<main class="card">
  <h1>Hello, Yare Height! 👋</h1>
  <p>Edit the HTML, CSS and JS on the left. The preview updates as you type.</p>
  <button id="cheer">Cheer</button>
  <p class="count">Cheers: <strong id="count">0</strong></p>
  <ul id="log"></ul>
</main>
`,
  css: `:root { font-family: system-ui, sans-serif; color-scheme: light dark; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center;
  background: linear-gradient(135deg, #fdf0b4, #b9c77f); }
.card { width: min(26rem, 90vw); padding: 1.75rem; border-radius: 1.5rem;
  background: #ffffffd9; box-shadow: 0 20px 40px -20px #2d371966; color: #1d2414; }
h1 { margin: 0 0 .5rem; font-size: 1.6rem; }
button { border: 0; border-radius: 999px; padding: .7rem 1.4rem; font-weight: 700;
  background: #4b5a2a; color: #fff; cursor: pointer; transition: transform .1s; }
button:active { transform: scale(.96); }
.count { font-size: 1.1rem; }
`,
  js: `const button = document.querySelector("#cheer");
const count = document.querySelector("#count");
const log = document.querySelector("#log");
let cheers = 0;

button.addEventListener("click", () => {
  cheers += 1;
  count.textContent = cheers;
  const item = document.createElement("li");
  item.textContent = \`Cheer #\${cheers} at \${new Date().toLocaleTimeString()}\`;
  log.prepend(item);
  console.log("Cheered!", { cheers });
});

console.info("Ready. Click the button and watch this console.");
`,
};

export const PYTHON_TEMPLATE = `# Python runs right in your browser (Pyodide / WebAssembly).
from statistics import mean

scores = {"Ada": [88, 92, 95], "Tunde": [75, 81, 90], "Chioma": [93, 97, 99]}

def grade(avg: float) -> str:
    return "A" if avg >= 90 else "B" if avg >= 80 else "C"

for name, marks in scores.items():
    avg = mean(marks)
    print(f"{name:<7} average {avg:5.1f}  grade {grade(avg)}")

best = max(scores, key=lambda n: mean(scores[n]))
print(f"\\nTop of the class: {best} 🎉")

# The value of the last line is shown as the result:
sorted(scores)
`;

export const RUST_TEMPLATE = `// Rust is compiled and run on the Rust Playground (stable, 2021 edition).
#[derive(Debug)]
struct Student {
    name: String,
    scores: Vec<u32>,
}

impl Student {
    fn average(&self) -> f64 {
        self.scores.iter().sum::<u32>() as f64 / self.scores.len() as f64
    }
}

fn main() {
    let class = vec![
        Student { name: "Ada".into(), scores: vec![88, 92, 95] },
        Student { name: "Tunde".into(), scores: vec![75, 81, 90] },
        Student { name: "Chioma".into(), scores: vec![93, 97, 99] },
    ];

    for s in &class {
        println!("{:<7} average {:>5.1}", s.name, s.average());
    }

    let best = class
        .iter()
        .max_by(|a, b| a.average().partial_cmp(&b.average()).unwrap())
        .unwrap();
    println!("\\nTop of the class: {} 🦀", best.name);
}
`;

export const RN_TEMPLATE_TS = `import React, { useState } from "react";
import { View, Text, TextInput, Pressable, FlatList, Switch, StyleSheet, Platform } from "react-native";

type Task = { id: string; title: string; done: boolean };

export default function App() {
  const [dark, setDark] = useState(false);
  const [text, setText] = useState("");
  const [tasks, setTasks] = useState<Task[]>([
    { id: "1", title: "Finish maths homework", done: false },
    { id: "2", title: "Join 4pm English class", done: true },
  ]);

  const add = () => {
    if (!text.trim()) return;
    setTasks((t) => [{ id: String(Date.now()), title: text.trim(), done: false }, ...t]);
    setText("");
    console.log("Added task:", text);
  };

  const c = dark ? colors.dark : colors.light;

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>My Tasks</Text>
        <Switch value={dark} onValueChange={setDark} />
      </View>
      <Text style={{ color: c.muted, marginBottom: 12 }}>
        Running on {Platform.OS === "ios" ? "iOS" : "Android"} preview
      </Text>

      <View style={styles.row}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Add a task…"
          placeholderTextColor={c.muted}
          style={[styles.input, { color: c.text, borderColor: c.border }]}
        />
        <Pressable onPress={add} style={({ pressed }) => [styles.add, pressed && { opacity: 0.7 }]}>
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setTasks((all) => all.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t)))}
            style={[styles.task, { backgroundColor: c.card }]}
          >
            <Text style={[styles.check]}>{item.done ? "✅" : "⬜️"}</Text>
            <Text style={{ color: c.text, textDecorationLine: item.done ? "line-through" : "none" }}>{item.title}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const colors = {
  light: { bg: "#f6f7ef", card: "#ffffff", text: "#1d2414", muted: "#6f7a5d", border: "#d9dccb" },
  dark: { bg: "#11150b", card: "#1f2814", text: "#f3f5e8", muted: "#aab39a", border: "#2b3420" },
};

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 16, paddingHorizontal: 20 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 28, fontWeight: "800" },
  row: { flexDirection: "row", gap: 8, marginBottom: 16 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  add: { backgroundColor: "#4b5a2a", borderRadius: 12, paddingHorizontal: 18, justifyContent: "center" },
  addText: { color: "#fff", fontWeight: "700" },
  task: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 14, marginBottom: 8 },
  check: { fontSize: 18 },
});
`;

/** Same app without type annotations. */
export const RN_TEMPLATE_JS = RN_TEMPLATE_TS.replace('type Task = { id: string; title: string; done: boolean };\n\n', "").replace("useState<Task[]>(", "useState(");
