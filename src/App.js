import { useState, useEffect } from "react";

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@300;400;500&display=swap');`;
const HABITS = ["Sport", "Lesen", "Meditation", "Viel Wasser", "Früh schlafen"];
const CATEGORIES = ["Lebensmittel", "Transport", "Freizeit", "Gesundheit", "Sonstiges"];
const SPORT_TYPES = ["Laufen", "Krafttraining", "Radfahren", "Yoga", "Schwimmen", "Wandern", "Sonstiges"];
const CHORE_INTERVALS = ["Täglich", "Wöchentlich", "2x pro Woche", "Monatlich"];
const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const TABS = [
  { id: "Heute", icon: "◷" },
  { id: "Woche", icon: "◈" },
  { id: "Sport", icon: "🏃" },
  { id: "Haushalt", icon: "🏠" },
  { id: "Finanzen", icon: "€" },
  { id: "Notizen", icon: "✎" },
  { id: "Health", icon: "❤" },
];

function getToday() { return new Date().toISOString().split("T")[0]; }
function getDateOffset(days) { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().split("T")[0]; }
function getWeekDates() {
  const today = new Date();
  const dow = today.getDay();
  const mon = new Date(today);
  mon.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d.toISOString().split("T")[0]; });
}

export default function Dashboard() {
  const [tab, setTab] = useState("Heute");
  const [time, setTime] = useState(new Date());
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const weekDates = getWeekDates();

  const [todos, setTodos] = useState([
    { id: 1, text: "Dashboard anpassen", done: false, time: "10:00" },
    { id: 2, text: "Einkaufen gehen", done: false, time: "14:00" },
    { id: 3, text: "30 Min spazieren", done: true, time: "08:00" },
  ]);
  const [newTodo, setNewTodo] = useState({ text: "", time: "" });
  const [habits, setHabits] = useState(() => { const h = {}; HABITS.forEach(hab => { h[hab] = {}; }); return h; });
  const [goals, setGoals] = useState([
    { id: 1, title: "10.000 Schritte täglich", progress: 65, max: 100, unit: "%" },
    { id: 2, title: "5 Bücher lesen", progress: 2, max: 5, unit: "Bücher" },
    { id: 3, title: "€500 sparen", progress: 320, max: 500, unit: "€" },
  ]);
  const [expenses, setExpenses] = useState([
    { id: 1, desc: "Supermarkt", amount: 42.5, cat: "Lebensmittel", date: getToday() },
    { id: 2, desc: "Netflix", amount: 17.99, cat: "Freizeit", date: getToday() },
  ]);
  const [newExp, setNewExp] = useState({ desc: "", amount: "", cat: "Lebensmittel" });
  const [notes, setNotes] = useState([
    { id: 1, text: "Idee: Morgens 10 Min planen", color: "#1a1a3a" },
    { id: 2, text: "Podcast: Lex Fridman", color: "#1a2e1a" },
  ]);
  const [newNote, setNewNote] = useState("");
  const [sports, setSports] = useState([
    { id: 1, type: "Laufen", duration: 35, intensity: "mittel", date: getDateOffset(-1), note: "Schöner Morgenrun" },
  ]);
  const [newSport, setNewSport] = useState({ type: "Laufen", duration: "", intensity: "mittel", note: "" });
  const [chores, setChores] = useState([
    { id: 1, name: "Staubsaugen", interval: "Wöchentlich", lastDone: null, nextDue: getDateOffset(-1) },
    { id: 2, name: "Bad putzen", interval: "Wöchentlich", lastDone: null, nextDue: getDateOffset(0) },
    { id: 3, name: "Wäsche waschen", interval: "2x pro Woche", lastDone: null, nextDue: getDateOffset(1) },
    { id: 4, name: "Müll rausbringen", interval: "Wöchentlich", lastDone: null, nextDue: getDateOffset(2) },
  ]);
  const [newChore, setNewChore] = useState({ name: "", interval: "Wöchentlich" });
  const [weeklyTasks, setWeeklyTasks] = useState([
    { id: 1, title: "Sport 3x", priority: "hoch", bestDay: "Mo", done: false },
    { id: 2, title: "Einkaufen", priority: "mittel", bestDay: "Sa", done: false },
    { id: 3, title: "Wohnung putzen", priority: "mittel", bestDay: "So", done: false },
  ]);
  const [newWeekly, setNewWeekly] = useState({ title: "", priority: "mittel", bestDay: "Mo" });
  const [reminders, setReminders] = useState([
    { id: 1, text: "Arzttermin anrufen", time: "09:00", date: getToday(), done: false },
    { id: 2, text: "Medikamente nehmen", time: "08:00", date: getToday(), done: false },
  ]);
  const [newReminder, setNewReminder] = useState({ text: "", time: "", date: getToday() });
  const [healthData, setHealthData] = useState(null);
  const [garminLoading, setGarminLoading] = useState(true);
  const [sleepHistory, setSleepHistory] = useState([]);
  const budget = 1200;

  // Load Garmin data
  const loadGarmin = () => {
    fetch("/garmin_data.json?t=" + Date.now())
      .then(r => r.json())
      .then(d => {
        const newData = {
          steps: d.steps || 0,
          sleep_hours: d.sleep_hours || null,
          deep_sleep_hours: d.deep_sleep_hours || null,
          rem_sleep_hours: d.rem_sleep_hours || null,
          body_battery: d.body_battery || null,
          avg_stress: d.avg_stress || null,
          resting_hr: d.resting_hr || null,
          recommendation: d.recommendation || null,
          optimal_bedtime: d.optimal_bedtime || null,
          optimal_sleep_duration: d.optimal_sleep_duration || null,
          date: d.date || null,
          source: "garmin",
        };
        setHealthData(newData);
        // Track sleep history
        if (d.sleep_hours) {
          setSleepHistory(prev => {
            const exists = prev.find(x => x.date === d.date);
            if (exists) return prev;
            return [...prev.slice(-6), { date: d.date, hours: d.sleep_hours, deep: d.deep_sleep_hours }];
          });
        }
        setGarminLoading(false);
      })
      .catch(() => setGarminLoading(false));
  };

  useEffect(() => {
    loadGarmin();
    // Reload every 30 minutes
    const interval = setInterval(loadGarmin, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { const fn = () => setIsMobile(window.innerWidth < 768); window.addEventListener("resize", fn); return () => window.removeEventListener("resize", fn); }, []);

  const toggleHabit = (hab, date) => setHabits(p => ({ ...p, [hab]: { ...p[hab], [date]: !p[hab][date] } }));
  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const todayStr = time.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  const overdueChores = chores.filter(c => c.nextDue <= getToday() && c.lastDone !== getToday());

  const doneChore = (id) => {
    setChores(p => p.map(c => {
      if (c.id !== id) return c;
      const days = c.interval === "Täglich" ? 1 : c.interval === "2x pro Woche" ? 3 : c.interval === "Monatlich" ? 30 : 7;
      return { ...c, lastDone: getToday(), nextDue: getDateOffset(days) };
    }));
  };

  const addNote = () => {
    if (!newNote.trim()) return;
    const colors = ["#1a1a3a", "#1a2e1a", "#2e1a1a", "#1a2a2e"];
    setNotes(p => [...p, { id: Date.now(), text: newNote.trim(), color: colors[p.length % 4] }]);
    setNewNote("");
  };

  const col = isMobile ? "1fr" : "1fr 1fr";

  // Sleep trend analysis
  const avgSleep = sleepHistory.length ? (sleepHistory.reduce((s, x) => s + x.hours, 0) / sleepHistory.length).toFixed(1) : null;
  const sleepTrend = sleepHistory.length >= 2
    ? sleepHistory[sleepHistory.length - 1].hours > sleepHistory[sleepHistory.length - 2].hours ? "↑" : "↓"
    : null;

  return (
    <div style={{ minHeight: "100vh", background: "#080810", fontFamily: "'DM Mono', monospace", color: "#e8e6f0", paddingBottom: isMobile ? 72 : 0 }}>
      <style>{`
        ${FONTS}
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: #2a2a4a; border-radius: 2px; }
        input::placeholder, textarea::placeholder { color: #3a3a5c; }
        input, select, textarea { outline: none; }
      `}</style>

      {/* Header */}
      <div style={{ background: "#0d0d1a", borderBottom: "1px solid #1a1a2e", padding: `12px ${isMobile ? "14px" : "24px"}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, zIndex: 100 }}>
        <div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: isMobile ? 17 : 20, fontWeight: 800, color: "#fff" }}>Mein Dashboard</div>
          <div style={{ fontSize: 10, color: "#4a4a6a", marginTop: 1 }}>{todayStr}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {overdueChores.length > 0 && <div style={{ background: "#2a1010", border: "1px solid #f87171", borderRadius: 20, padding: "3px 8px", fontSize: 10, color: "#f87171" }}>⚠ {overdueChores.length}</div>}
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: isMobile ? 22 : 26, fontWeight: 700, color: "#a78bfa" }}>
            {time.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
      </div>

      {/* Desktop Tabs */}
      {!isMobile && (
        <div style={{ display: "flex", gap: 4, padding: "10px 24px", background: "#0d0d1a", borderBottom: "1px solid #1a1a2e", overflowX: "auto" }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ padding: "5px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontFamily: "'DM Mono',monospace", fontSize: 12, background: tab === t.id ? "#a78bfa" : "#1a1a2e", color: tab === t.id ? "#fff" : "#6b6b9a", whiteSpace: "nowrap" }}>
              {t.icon} {t.id}
            </button>
          ))}
        </div>
      )}

      <div style={{ padding: isMobile ? "14px" : "24px" }}>

        {/* ── HEUTE ── */}
        {tab === "Heute" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: col, gap: 16 }}>
              <Card title="Tagesplan" accent="#a78bfa" icon="◷">
                <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                  <input value={newTodo.text} onChange={e => setNewTodo(p => ({ ...p, text: e.target.value }))}
                    onKeyDown={e => e.key === "Enter" && newTodo.text && (setTodos(p => [...p, { id: Date.now(), ...newTodo, done: false }]), setNewTodo({ text: "", time: "" }))}
                    placeholder="Neue Aufgabe..." style={{ ...iS, flex: 1 }} />
                  <input value={newTodo.time} onChange={e => setNewTodo(p => ({ ...p, time: e.target.value }))} type="time" style={{ ...iS, width: 90 }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {[...todos].sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99")).map(todo => (
                    <div key={todo.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 10, background: "#111120", cursor: "pointer" }}
                      onClick={() => setTodos(p => p.map(t => t.id === todo.id ? { ...t, done: !t.done } : t))}>
                      <CB checked={todo.done} color="#a78bfa" />
                      {todo.time && <span style={{ fontSize: 10, color: "#a78bfa", flexShrink: 0 }}>{todo.time}</span>}
                      <span style={{ fontSize: 13, flex: 1, color: todo.done ? "#3a3a5c" : "#e8e6f0", textDecoration: todo.done ? "line-through" : "none" }}>{todo.text}</span>
                      <span onClick={e => { e.stopPropagation(); setTodos(p => p.filter(t => t.id !== todo.id)); }} style={{ color: "#2a2a4a", cursor: "pointer", fontSize: 18, padding: "0 4px" }}>×</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="Reminder" accent="#f59e0b" icon="🔔">
                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
                  <input value={newReminder.text} onChange={e => setNewReminder(p => ({ ...p, text: e.target.value }))} placeholder="Reminder..." style={iS} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    <input value={newReminder.time} onChange={e => setNewReminder(p => ({ ...p, time: e.target.value }))} type="time" style={iS} />
                    <input value={newReminder.date} onChange={e => setNewReminder(p => ({ ...p, date: e.target.value }))} type="date" style={iS} />
                  </div>
                  <Btn color="#f59e0b" onClick={() => { if (!newReminder.text) return; setReminders(p => [...p, { id: Date.now(), ...newReminder, done: false }]); setNewReminder({ text: "", time: "", date: getToday() }); }}>+ Hinzufügen</Btn>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {reminders.map(r => (
                    <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 10, background: r.date === getToday() ? "#1a1500" : "#111120", border: `1px solid ${r.date === getToday() ? "#f59e0b33" : "transparent"}` }}>
                      <div onClick={() => setReminders(p => p.map(x => x.id === r.id ? { ...x, done: !x.done } : x))} style={{ cursor: "pointer" }}>
                        <CB checked={r.done} color="#f59e0b" />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, color: r.done ? "#3a3a5c" : "#e8e6f0", textDecoration: r.done ? "line-through" : "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.text}</div>
                        <div style={{ fontSize: 10, color: "#4a4a6a" }}>{r.date}{r.time && ` · ${r.time}`}</div>
                      </div>
                      <span onClick={() => setReminders(p => p.filter(x => x.id !== r.id))} style={{ color: "#2a2a4a", cursor: "pointer", fontSize: 18, padding: "0 4px" }}>×</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <Card title="Gewohnheiten heute" accent="#34d399" icon="◈">
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(5, 1fr)", gap: 8 }}>
                {HABITS.map(h => (
                  <div key={h} onClick={() => toggleHabit(h, getToday())}
                    style={{ padding: "10px 12px", borderRadius: 10, background: habits[h][getToday()] ? "#0a2a1a" : "#111120", border: `1.5px solid ${habits[h][getToday()] ? "#34d399" : "#1a1a2e"}`, cursor: "pointer", fontSize: 12, color: habits[h][getToday()] ? "#34d399" : "#4a4a6a", display: "flex", alignItems: "center", gap: 8 }}>
                    <CB checked={habits[h][getToday()]} color="#34d399" small />
                    {h}
                  </div>
                ))}
              </div>
            </Card>

            <div style={{ display: "grid", gridTemplateColumns: col, gap: 16 }}>
              <Card title="Tages-Übersicht" accent="#c084fc" icon="◐">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Stat label="Aufgaben" value={`${todos.filter(t => t.done).length}/${todos.length}`} color="#a78bfa" />
                  <Stat label="Gewohnheiten" value={`${HABITS.filter(h => habits[h][getToday()]).length}/${HABITS.length}`} color="#34d399" />
                  <Stat label="Ausgaben heute" value={`€${expenses.filter(e => e.date === getToday()).reduce((s, e) => s + e.amount, 0).toFixed(2)}`} color="#f87171" />
                  <Stat label="Reminder offen" value={reminders.filter(r => r.date === getToday() && !r.done).length} color="#f59e0b" />
                </div>
              </Card>

              {healthData && (
                <Card title="Heute · Garmin" accent="#f472b6" icon="⌚">
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <Stat label="Schritte" value={healthData.steps?.toLocaleString() || "—"} color="#f472b6" />
                    <Stat label="Body Battery" value={healthData.body_battery != null ? `${healthData.body_battery}%` : "—"} color={healthData.body_battery >= 70 ? "#34d399" : healthData.body_battery >= 40 ? "#f59e0b" : "#f87171"} />
                    <Stat label="Ruhepuls" value={healthData.resting_hr ? `${healthData.resting_hr} bpm` : "—"} color="#f87171" />
                    <Stat label="Stress Ø" value={healthData.avg_stress ?? "—"} color="#f59e0b" />
                  </div>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* ── WOCHE ── */}
        {tab === "Woche" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Card title="Wöchentliche Aufgaben" accent="#a78bfa" icon="📋">
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
                <input value={newWeekly.title} onChange={e => setNewWeekly(p => ({ ...p, title: e.target.value }))} placeholder="Aufgabe..." style={iS} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  <select value={newWeekly.bestDay} onChange={e => setNewWeekly(p => ({ ...p, bestDay: e.target.value }))} style={iS}>
                    {DAYS.map(d => <option key={d}>{d}</option>)}
                  </select>
                  <select value={newWeekly.priority} onChange={e => setNewWeekly(p => ({ ...p, priority: e.target.value }))} style={iS}>
                    {["hoch", "mittel", "niedrig"].map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <Btn color="#a78bfa" onClick={() => { if (!newWeekly.title) return; setWeeklyTasks(p => [...p, { id: Date.now(), ...newWeekly, done: false }]); setNewWeekly({ title: "", priority: "mittel", bestDay: "Mo" }); }}>+ Hinzufügen</Btn>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {weeklyTasks.map(task => (
                  <div key={task.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px", borderRadius: 10, background: "#111120" }}>
                    <div onClick={() => setWeeklyTasks(p => p.map(t => t.id === task.id ? { ...t, done: !t.done } : t))} style={{ cursor: "pointer" }}>
                      <CB checked={task.done} color="#a78bfa" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: task.done ? "#3a3a5c" : "#e8e6f0", textDecoration: task.done ? "line-through" : "none" }}>{task.title}</div>
                      <div style={{ fontSize: 10, color: "#4a4a6a", marginTop: 2 }}>Bester Tag: {task.bestDay} · <span style={{ color: task.priority === "hoch" ? "#f87171" : task.priority === "mittel" ? "#f59e0b" : "#34d399" }}>{task.priority}</span></div>
                    </div>
                    <span onClick={() => setWeeklyTasks(p => p.filter(t => t.id !== task.id))} style={{ color: "#2a2a4a", cursor: "pointer", fontSize: 18 }}>×</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Gewohnheiten Woche" accent="#34d399" icon="◈">
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", color: "#4a4a6a", fontWeight: 400, paddingBottom: 10, paddingRight: 8 }}></th>
                      {DAYS.map((d, i) => <th key={d} style={{ color: weekDates[i] === getToday() ? "#34d399" : "#4a4a6a", fontWeight: weekDates[i] === getToday() ? 700 : 400, textAlign: "center", width: 34, paddingBottom: 10 }}>{d}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {HABITS.map(hab => (
                      <tr key={hab}>
                        <td style={{ color: "#c4c2d4", paddingRight: 8, paddingBottom: 8, whiteSpace: "nowrap" }}>{hab}</td>
                        {weekDates.map(date => (
                          <td key={date} style={{ textAlign: "center", paddingBottom: 8 }}>
                            <div onClick={() => toggleHabit(hab, date)} style={{ width: 26, height: 26, borderRadius: 6, background: habits[hab][date] ? "#34d399" : "#111120", border: `1.5px solid ${habits[hab][date] ? "#34d399" : "#1a1a2e"}`, cursor: "pointer", margin: "auto", display: "flex", alignItems: "center", justifyContent: "center" }}>
                              {habits[hab][date] && <span style={{ fontSize: 12, color: "#000" }}>✓</span>}
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Ziele" accent="#f59e0b" icon="◎">
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {goals.map(goal => (
                  <div key={goal.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontSize: 12, color: "#c4c2d4" }}>{goal.title}</span>
                      <span style={{ fontSize: 12, color: "#f59e0b" }}>{goal.progress}/{goal.max} {goal.unit}</span>
                    </div>
                    <div style={{ height: 8, background: "#111120", borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${Math.min((goal.progress / goal.max) * 100, 100)}%`, background: "linear-gradient(90deg,#f59e0b,#fcd34d)", borderRadius: 4 }} />
                    </div>
                    <input type="range" min={0} max={goal.max} value={goal.progress} onChange={e => setGoals(p => p.map(g => g.id === goal.id ? { ...g, progress: Number(e.target.value) } : g))} style={{ width: "100%", marginTop: 8, accentColor: "#f59e0b" }} />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ── SPORT ── */}
        {tab === "Sport" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: col, gap: 16 }}>
              <Card title="Session erfassen" accent="#34d399" icon="🏃">
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <select value={newSport.type} onChange={e => setNewSport(p => ({ ...p, type: e.target.value }))} style={iS}>
                    {SPORT_TYPES.map(s => <option key={s}>{s}</option>)}
                  </select>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <input value={newSport.duration} onChange={e => setNewSport(p => ({ ...p, duration: e.target.value }))} placeholder="Dauer (Min)" type="number" style={iS} />
                    <select value={newSport.intensity} onChange={e => setNewSport(p => ({ ...p, intensity: e.target.value }))} style={iS}>
                      {["leicht", "mittel", "intensiv"].map(i => <option key={i}>{i}</option>)}
                    </select>
                  </div>
                  <input value={newSport.note} onChange={e => setNewSport(p => ({ ...p, note: e.target.value }))} placeholder="Notiz (optional)..." style={iS} />
                  <Btn color="#34d399" onClick={() => { if (!newSport.duration) return; setSports(p => [...p, { id: Date.now(), ...newSport, date: getToday() }]); setNewSport({ type: "Laufen", duration: "", intensity: "mittel", note: "" }); }}>+ Session speichern</Btn>
                </div>
              </Card>
              <Card title="Statistiken" accent="#34d399" icon="📊">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Stat label="Sessions gesamt" value={sports.length} color="#34d399" />
                  <Stat label="Diese Woche" value={sports.filter(s => s.date >= weekDates[0]).length} color="#6ee7b7" />
                  <Stat label="Gesamtzeit" value={`${sports.reduce((s, x) => s + Number(x.duration), 0)} Min`} color="#34d399" />
                  <Stat label="Ø Dauer" value={`${sports.length ? Math.round(sports.reduce((s, x) => s + Number(x.duration), 0) / sports.length) : 0} Min`} color="#6ee7b7" />
                </div>
              </Card>
            </div>
            <Card title="Session-Verlauf" accent="#34d399" icon="📅">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[...sports].reverse().map(s => (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px", borderRadius: 10, background: "#111120" }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: "#0a2a1a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>
                      {s.type === "Laufen" ? "🏃" : s.type === "Krafttraining" ? "💪" : s.type === "Radfahren" ? "🚴" : s.type === "Yoga" ? "🧘" : s.type === "Schwimmen" ? "🏊" : "⚡"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, color: "#e8e6f0" }}>{s.type} · {s.duration} Min</div>
                      <div style={{ fontSize: 10, color: "#4a4a6a", marginTop: 2 }}>{s.date} · <span style={{ color: s.intensity === "intensiv" ? "#f87171" : s.intensity === "mittel" ? "#f59e0b" : "#34d399" }}>{s.intensity}</span>{s.note && ` · ${s.note}`}</div>
                    </div>
                    <span onClick={() => setSports(p => p.filter(x => x.id !== s.id))} style={{ color: "#2a2a4a", cursor: "pointer", fontSize: 20 }}>×</span>
                  </div>
                ))}
                {!sports.length && <div style={{ textAlign: "center", color: "#3a3a5c", padding: 20, fontSize: 13 }}>Noch keine Sessions</div>}
              </div>
            </Card>
          </div>
        )}

        {/* ── HAUSHALT ── */}
        {tab === "Haushalt" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: col, gap: 16 }}>
              <Card title="Neue Aufgabe" accent="#60a5fa" icon="🏠">
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <input value={newChore.name} onChange={e => setNewChore(p => ({ ...p, name: e.target.value }))} placeholder="z.B. Fenster putzen..." style={iS} />
                  <select value={newChore.interval} onChange={e => setNewChore(p => ({ ...p, interval: e.target.value }))} style={iS}>
                    {CHORE_INTERVALS.map(i => <option key={i}>{i}</option>)}
                  </select>
                  <Btn color="#60a5fa" onClick={() => { if (!newChore.name) return; setChores(p => [...p, { id: Date.now(), ...newChore, lastDone: null, nextDue: getToday() }]); setNewChore({ name: "", interval: "Wöchentlich" }); }}>+ Hinzufügen</Btn>
                </div>
              </Card>
              <Card title="Übersicht" accent="#60a5fa" icon="📊">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Stat label="Gesamt" value={chores.length} color="#60a5fa" />
                  <Stat label="Fällig" value={overdueChores.length} color="#f87171" />
                  <Stat label="Erledigt heute" value={chores.filter(c => c.lastDone === getToday()).length} color="#34d399" />
                  <Stat label="Diese Woche" value={chores.filter(c => c.lastDone >= weekDates[0]).length} color="#60a5fa" />
                </div>
              </Card>
            </div>
            <Card title="Alle Aufgaben" accent="#60a5fa" icon="✓">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[...chores].sort((a, b) => a.nextDue.localeCompare(b.nextDue)).map(c => {
                  const overdue = c.nextDue <= getToday() && c.lastDone !== getToday();
                  const doneToday = c.lastDone === getToday();
                  return (
                    <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px", borderRadius: 10, background: "#111120", border: `1px solid ${overdue ? "#f8717133" : "#1a1a2e"}` }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, color: doneToday ? "#3a3a5c" : "#e8e6f0" }}>{c.name}</div>
                        <div style={{ fontSize: 10, color: "#4a4a6a", marginTop: 2 }}>
                          {c.interval} · {overdue ? <span style={{ color: "#f87171" }}>Fällig seit {c.nextDue}</span> : <span>Fällig: {c.nextDue}</span>}
                          {c.lastDone && ` · Zuletzt: ${c.lastDone}`}
                        </div>
                      </div>
                      <button onClick={() => doneChore(c.id)} style={{ background: doneToday ? "#0a2a1a" : "#0a1020", border: `1px solid ${doneToday ? "#34d39966" : "#60a5fa44"}`, borderRadius: 8, color: doneToday ? "#34d399" : "#60a5fa", cursor: "pointer", padding: "8px 14px", fontSize: 12, fontFamily: "'DM Mono',monospace", whiteSpace: "nowrap" }}>
                        {doneToday ? "✓ Erledigt" : "Erledigen"}
                      </button>
                      <span onClick={() => setChores(p => p.filter(x => x.id !== c.id))} style={{ color: "#2a2a4a", cursor: "pointer", fontSize: 20 }}>×</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* ── FINANZEN ── */}
        {tab === "Finanzen" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: col, gap: 16 }}>
              <Card title="Ausgabe hinzufügen" accent="#f87171" icon="€">
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <input value={newExp.desc} onChange={e => setNewExp(p => ({ ...p, desc: e.target.value }))} placeholder="Beschreibung..." style={iS} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <input value={newExp.amount} onChange={e => setNewExp(p => ({ ...p, amount: e.target.value }))} placeholder="Betrag (€)" type="number" style={iS} />
                    <select value={newExp.cat} onChange={e => setNewExp(p => ({ ...p, cat: e.target.value }))} style={iS}>
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <Btn color="#f87171" onClick={() => { if (!newExp.desc || !newExp.amount) return; setExpenses(p => [...p, { id: Date.now(), ...newExp, amount: parseFloat(newExp.amount), date: getToday() }]); setNewExp({ desc: "", amount: "", cat: "Lebensmittel" }); }}>+ Hinzufügen</Btn>
                </div>
              </Card>
              <Card title="Budget" accent="#f87171" icon="📊">
                <div style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: "#6b6b9a" }}>Monatsbudget</span>
                    <span style={{ fontSize: 13, color: totalSpent > budget ? "#f87171" : "#34d399", fontWeight: 600 }}>€{totalSpent.toFixed(2)} / €{budget}</span>
                  </div>
                  <div style={{ height: 8, background: "#111120", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${Math.min((totalSpent / budget) * 100, 100)}%`, background: totalSpent > budget ? "#f87171" : "linear-gradient(90deg,#34d399,#6ee7b7)", borderRadius: 4 }} />
                  </div>
                  <div style={{ fontSize: 11, color: "#4a4a6a", marginTop: 6 }}>Verfügbar: €{(budget - totalSpent).toFixed(2)}</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {CATEGORIES.map(cat => { const total = expenses.filter(e => e.cat === cat).reduce((s, e) => s + e.amount, 0); return total > 0 ? <Stat key={cat} label={cat} value={`€${total.toFixed(2)}`} color="#f87171" /> : null; })}
                </div>
              </Card>
            </div>
            <Card title="Verlauf" accent="#f87171" icon="📋">
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {[...expenses].reverse().map(e => (
                  <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: "#111120", borderRadius: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, color: "#e8e6f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.desc}</div>
                      <div style={{ fontSize: 10, color: "#4a4a6a" }}>{e.cat} · {e.date}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                      <span style={{ fontSize: 14, color: "#f87171", fontWeight: 600 }}>-€{e.amount.toFixed(2)}</span>
                      <span onClick={() => setExpenses(p => p.filter(x => x.id !== e.id))} style={{ color: "#2a2a4a", cursor: "pointer", fontSize: 20 }}>×</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ── NOTIZEN ── */}
        {tab === "Notizen" && (
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <input
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addNote()}
                placeholder="Neue Notiz oder Idee..."
                style={{ ...iS, flex: 1, fontSize: 14, padding: "12px 14px" }}
              />
              <button
                onClick={addNote}
                style={{ background: "#60a5fa22", border: "1px solid #60a5fa55", borderRadius: 10, color: "#60a5fa", cursor: "pointer", padding: "12px 18px", fontSize: 18, fontFamily: "'DM Mono',monospace", flexShrink: 0 }}>
                +
              </button>
            </div>
            {notes.length === 0 && (
              <div style={{ textAlign: "center", color: "#3a3a5c", fontSize: 13, padding: 40 }}>Noch keine Notizen – tippe oben und drücke Enter!</div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "1fr 1fr 1fr", gap: 12 }}>
              {notes.map(n => (
                <div key={n.id} style={{ padding: 14, borderRadius: 12, background: n.color, borderLeft: "3px solid #60a5fa", fontSize: 13, color: "#d4d2e4", lineHeight: 1.6, position: "relative", minHeight: 70, wordBreak: "break-word" }}>
                  {n.text}
                  <span onClick={() => setNotes(p => p.filter(x => x.id !== n.id))} style={{ position: "absolute", top: 8, right: 10, color: "#5a5a7a", cursor: "pointer", fontSize: 18 }}>×</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── HEALTH ── */}
        {tab === "Health" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Status */}
            <div style={{ padding: "12px 16px", borderRadius: 12, background: garminLoading ? "#1a1a2e" : healthData ? "#0a1a0a" : "#1a1000", border: `1px solid ${garminLoading ? "#2a2a4a" : healthData ? "#34d39944" : "#f59e0b44"}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 18 }}>{garminLoading ? "⏳" : healthData ? "✅" : "⚠️"}</span>
                <div style={{ fontSize: 12, color: garminLoading ? "#6b6b9a" : healthData ? "#34d399" : "#f59e0b" }}>
                  {garminLoading ? "Laden..." : healthData ? `Garmin verbunden · ${healthData.date}` : "Keine Daten · garmin_sync.py ausführen"}
                </div>
              </div>
              <button onClick={loadGarmin} style={{ background: "#1a1a2e", border: "1px solid #2a2a4a", borderRadius: 8, color: "#6b6b9a", cursor: "pointer", padding: "4px 10px", fontSize: 11, fontFamily: "'DM Mono',monospace" }}>↻ Neu laden</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: col, gap: 16 }}>
              {/* Heutige Daten */}
              <Card title="Heutige Daten" accent="#f472b6" icon="⌚">
                {healthData ? (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <Stat label="Schritte" value={healthData.steps?.toLocaleString() || "—"} color="#f472b6" />
                    <Stat label="Ruhepuls" value={healthData.resting_hr ? `${healthData.resting_hr} bpm` : "—"} color="#f87171" />
                    <Stat label="Schlaf" value={healthData.sleep_hours ? `${healthData.sleep_hours}h` : "—"} color="#a78bfa" />
                    <Stat label="Tiefschlaf" value={healthData.deep_sleep_hours ? `${healthData.deep_sleep_hours}h` : "—"} color="#7c3aed" />
                    <Stat label="Body Battery" value={healthData.body_battery != null ? `${healthData.body_battery}%` : "—"} color="#34d399" />
                    <Stat label="Stress Ø" value={healthData.avg_stress ?? "—"} color="#f59e0b" />
                  </div>
                ) : (
                  <div style={{ textAlign: "center", color: "#3a3a5c", fontSize: 13, padding: 30 }}>{garminLoading ? "Laden..." : "Keine Daten"}</div>
                )}
              </Card>

              {/* Body Battery */}
              <Card title="Body Battery" accent="#34d399" icon="⚡">
                {healthData?.body_battery != null ? (
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 64, fontWeight: 800, color: healthData.body_battery >= 70 ? "#34d399" : healthData.body_battery >= 40 ? "#f59e0b" : "#f87171", lineHeight: 1 }}>
                      {healthData.body_battery}
                    </div>
                    <div style={{ fontSize: 11, color: "#6b6b9a", marginTop: 4, marginBottom: 14 }}>von 100%</div>
                    <div style={{ height: 10, background: "#111120", borderRadius: 5, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${healthData.body_battery}%`, background: healthData.body_battery >= 70 ? "linear-gradient(90deg,#34d399,#6ee7b7)" : healthData.body_battery >= 40 ? "linear-gradient(90deg,#f59e0b,#fcd34d)" : "linear-gradient(90deg,#f87171,#fca5a5)", borderRadius: 5, transition: "width 0.5s" }} />
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: "center", color: "#3a3a5c", fontSize: 13, padding: 30 }}>Keine Daten</div>
                )}
              </Card>
            </div>

            {/* Optimale Schlafzeiten */}
            <Card title="Optimaler Schlaf" accent="#a78bfa" icon="🌙">
              <div style={{ display: "grid", gridTemplateColumns: col, gap: 16 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#6b6b9a", marginBottom: 10 }}>Empfehlung für heute Nacht</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ padding: "12px 14px", borderRadius: 10, background: "#111120", display: "flex", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 12, color: "#6b6b9a" }}>Schlafen gehen</span>
                      <span style={{ fontSize: 14, color: "#a78bfa", fontFamily: "'Syne',sans-serif", fontWeight: 700 }}>
                        {healthData?.body_battery != null
                          ? healthData.body_battery >= 60 ? "23:00" : healthData.body_battery >= 40 ? "22:30" : "22:00"
                          : "22:30"}
                      </span>
                    </div>
                    <div style={{ padding: "12px 14px", borderRadius: 10, background: "#111120", display: "flex", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 12, color: "#6b6b9a" }}>Aufwachen</span>
                      <span style={{ fontSize: 14, color: "#34d399", fontFamily: "'Syne',sans-serif", fontWeight: 700 }}>
                        {healthData?.body_battery != null
                          ? healthData.body_battery >= 60 ? "07:00" : healthData.body_battery >= 40 ? "06:30" : "06:00"
                          : "06:30"}
                      </span>
                    </div>
                    <div style={{ padding: "12px 14px", borderRadius: 10, background: "#111120", display: "flex", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 12, color: "#6b6b9a" }}>Optimale Dauer</span>
                      <span style={{ fontSize: 14, color: "#f59e0b", fontFamily: "'Syne',sans-serif", fontWeight: 700 }}>
                        {healthData?.avg_stress != null && healthData.avg_stress > 50 ? "8.0h" : "7.5h"}
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#6b6b9a", marginBottom: 10 }}>Schlaf-Trend (letzte Tage) {sleepTrend && <span style={{ color: sleepTrend === "↑" ? "#34d399" : "#f87171" }}>{sleepTrend}</span>}</div>
                  {sleepHistory.length > 0 ? (
                    <div>
                      <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 60, marginBottom: 8 }}>
                        {sleepHistory.map((s, i) => (
                          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                            <div style={{ width: "100%", background: s.hours >= 7.5 ? "#34d399" : s.hours >= 6 ? "#f59e0b" : "#f87171", borderRadius: "3px 3px 0 0", height: `${(s.hours / 10) * 60}px` }} />
                            <span style={{ fontSize: 9, color: "#4a4a6a" }}>{s.date.slice(5)}</span>
                          </div>
                        ))}
                      </div>
                      {avgSleep && <div style={{ fontSize: 11, color: "#6b6b9a" }}>Ø Schlaf: <span style={{ color: "#a78bfa" }}>{avgSleep}h</span></div>}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: "#3a3a5c", padding: "20px 0" }}>Noch keine Verlaufsdaten – sammelt sich automatisch</div>
                  )}
                </div>
              </div>
            </Card>

            {/* KI Coach */}
            <Card title="KI-Coach Empfehlung" accent="#a78bfa" icon="🤖">
              {healthData?.recommendation ? (
                <div>
                  <div style={{ padding: 16, background: "#0d0d20", borderRadius: 12, border: `1px solid ${healthData.recommendation.level === "high" ? "#34d39944" : healthData.recommendation.level === "medium" ? "#f59e0b44" : "#f8717144"}`, marginBottom: 14 }}>
                    <div style={{ fontSize: 15, color: healthData.recommendation.level === "high" ? "#34d399" : healthData.recommendation.level === "medium" ? "#f59e0b" : "#f87171", lineHeight: 1.7, fontFamily: "'Syne',sans-serif", fontWeight: 600 }}>
                      {healthData.recommendation.text}
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "1fr 1fr 1fr", gap: 10 }}>
                    <div style={{ padding: "10px 14px", borderRadius: 10, background: "#111120", fontSize: 12 }}>
                      <div style={{ color: "#4a4a6a", marginBottom: 4 }}>Aktivität</div>
                      <div style={{ color: "#e8e6f0" }}>{healthData.recommendation.level === "high" ? "Krafttraining / Laufen" : healthData.recommendation.level === "medium" ? "Leichter Lauf" : "Yoga / Spaziergang"}</div>
                    </div>
                    <div style={{ padding: "10px 14px", borderRadius: 10, background: "#111120", fontSize: 12 }}>
                      <div style={{ color: "#4a4a6a", marginBottom: 4 }}>Dauer</div>
                      <div style={{ color: "#e8e6f0" }}>{healthData.recommendation.level === "high" ? "45-60 Min" : healthData.recommendation.level === "medium" ? "30-45 Min" : "20-30 Min"}</div>
                    </div>
                    <div style={{ padding: "10px 14px", borderRadius: 10, background: "#111120", fontSize: 12 }}>
                      <div style={{ color: "#4a4a6a", marginBottom: 4 }}>Intensität</div>
                      <div style={{ color: "#e8e6f0" }}>{healthData.recommendation.level === "high" ? "Hoch" : healthData.recommendation.level === "medium" ? "Mittel" : "Niedrig"}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: "center", color: "#3a3a5c", fontSize: 13, padding: 24 }}>
                  {garminLoading ? "Lade Empfehlung..." : "Führe garmin_sync.py aus um eine Empfehlung zu erhalten."}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>

      {/* Mobile Bottom Nav */}
      {isMobile && (
        <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#0d0d1a", borderTop: "1px solid #1a1a2e", display: "flex", zIndex: 100, paddingBottom: "env(safe-area-inset-bottom)" }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, padding: "10px 2px 8px", border: "none", background: "transparent", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <span style={{ fontSize: 16 }}>{t.icon}</span>
              <span style={{ fontSize: 9, color: tab === t.id ? "#a78bfa" : "#4a4a6a", fontFamily: "'DM Mono',monospace" }}>{t.id}</span>
              {tab === t.id && <div style={{ width: 16, height: 2, background: "#a78bfa", borderRadius: 1 }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Card({ title, accent, icon, children }) {
  return (
    <div style={{ background: "#0d0d1a", borderRadius: 16, padding: 18, border: "1px solid #1a1a2e", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: accent, opacity: 0.8 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 14 }}>{icon}</span>
        <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: "#fff" }}>{title}</span>
      </div>
      {children}
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div style={{ background: "#111120", borderRadius: 10, padding: "10px 12px" }}>
      <div style={{ fontSize: 10, color: "#4a4a6a", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 18, fontFamily: "'Syne',sans-serif", fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

function CB({ checked, color, small }) {
  const s = small ? 14 : 18;
  return (
    <div style={{ width: s, height: s, borderRadius: 4, border: `2px solid ${checked ? color : "#2a2a4a"}`, background: checked ? color : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      {checked && <span style={{ color: "#000", fontSize: s - 6 }}>✓</span>}
    </div>
  );
}

function Btn({ color, onClick, children }) {
  return (
    <button onClick={onClick} style={{ background: `${color}22`, border: `1px solid ${color}55`, borderRadius: 10, color, cursor: "pointer", padding: "10px 14px", fontSize: 13, fontFamily: "'DM Mono',monospace", width: "100%" }}>
      {children}
    </button>
  );
}

const iS = { background: "#111120", border: "1px solid #1a1a2e", borderRadius: 10, padding: "10px 12px", color: "#e8e6f0", fontSize: 13, fontFamily: "'DM Mono',monospace", width: "100%" };