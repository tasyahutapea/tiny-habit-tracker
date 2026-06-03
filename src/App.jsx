import { useState, useEffect, useMemo, useCallback } from "react";

/* =======================
   DATE UTILITIES
======================= */
const getToday = () => new Date().toISOString().split("T")[0];

const getYesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
};

const getLastNDays = (n) => {
  const res = [];
  const base = new Date();

  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    res.push(d.toISOString().split("T")[0]);
  }

  return res;
};

/* =======================
   MAIN APP
======================= */
export default function App() {
  const [habits, setHabits] = useState([]);
  const [input, setInput] = useState("");
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [editing, setEditing] = useState({ id: null, text: "" });

  /* =======================
     INIT LOAD
  ======================= */
  useEffect(() => {
    try {
      const saved = localStorage.getItem("habits");
      if (saved) {
        const parsed = JSON.parse(saved);
        setHabits(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      localStorage.removeItem("habits");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("habits", JSON.stringify(habits));
  }, [habits]);

  /* =======================
     ACTIONS
  ======================= */
  const addHabit = useCallback(() => {
    const name = input.trim();
    if (!name) return;

    setHabits((prev) => [
      ...prev,
      {
        id: crypto.randomUUID?.() || Date.now(),
        name,
        streak: 0,
        lastDate: null,
        completedDates: [],
        createdAt: getToday(),
      },
    ]);

    setInput("");
  }, [input]);

  const deleteHabit = useCallback((id) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const resetHabit = useCallback((id) => {
    setHabits((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, streak: 0, lastDate: null, completedDates: [] }
          : h
      )
    );
  }, []);

  const startEdit = useCallback((habit) => {
    setEditing({ id: habit.id, text: habit.name });
    setMenuOpenId(null);
  }, []);

  const saveEdit = useCallback(() => {
    setHabits((prev) =>
      prev.map((h) =>
        h.id === editing.id ? { ...h, name: editing.text.trim() } : h
      )
    );
    setEditing({ id: null, text: "" });
  }, [editing]);

  const checkIn = useCallback((id) => {
    const today = getToday();
    const yest = getYesterday();

    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        if (h.lastDate === today) return h;

        const isContinuation = h.lastDate === yest;
        const newStreak = isContinuation ? h.streak + 1 : 1;

        const completed = new Set(h.completedDates || []);
        completed.add(today);

        return {
          ...h,
          streak: newStreak,
          lastDate: today,
          completedDates: Array.from(completed),
        };
      })
    );
  }, []);

  /* =======================
     ANALYTICS
  ======================= */
  const analytics = useMemo(() => {
    const totalHabits = habits.length;

    const totalCheckins = habits.reduce(
      (acc, h) => acc + (h.completedDates?.length || 0),
      0
    );

    const longestStreak = habits.reduce(
      (max, h) => Math.max(max, h.streak || 0),
      0
    );

    const consistency =
      totalHabits > 0
        ? Math.min(
            100,
            Math.round((totalCheckins / (totalHabits * 30)) * 100)
          )
        : 0;

    return { totalHabits, totalCheckins, longestStreak, consistency };
  }, [habits]);

  /* =======================
     UI
  ======================= */
  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <Header />

        <Stats analytics={analytics} />

        <div style={styles.inputRow}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Add a habit..."
            style={styles.input}
          />
          <button onClick={addHabit} style={styles.primaryBtn}>
            Add
          </button>
        </div>

        {habits.length === 0 && (
          <div style={styles.empty}>No habits yet. Start today.</div>
        )}

        <div style={styles.list}>
          {habits.map((h) => (
            <div key={h.id} style={styles.card}>
              <div style={styles.cardTop}>
                {editing.id === h.id ? (
                  <input
                    value={editing.text}
                    onChange={(e) =>
                      setEditing((p) => ({ ...p, text: e.target.value }))
                    }
                    style={styles.editInput}
                  />
                ) : (
                  <div style={styles.habitName}>{h.name}</div>
                )}

                <div style={styles.badge(h.streak)}>{h.streak}🔥</div>
              </div>

              <button
                onClick={() => checkIn(h.id)}
                style={styles.checkBtn}
              >
                Check-in today
              </button>

              <div style={styles.heatmapWrap}>
                <div style={styles.heatmapLabel}>Last 30 days</div>
                <div style={styles.heatmap}>
                  {getLastNDays(30).map((d) => (
                    <div
                      key={d}
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 3,
                        background: h.completedDates?.includes(d)
                          ? "#22c55e"
                          : "#1f2937",
                      }}
                    />
                  ))}
                </div>
              </div>

              <div style={styles.menu}>
                <button
                  onClick={() =>
                    setMenuOpenId(menuOpenId === h.id ? null : h.id)
                  }
                  style={styles.ghostBtn}
                >
                  Actions
                </button>

                {menuOpenId === h.id && (
                  <div style={styles.menuBox}>
                    {editing.id === h.id ? (
                      <button onClick={saveEdit} style={styles.smallBtn}>
                        Save
                      </button>
                    ) : (
                      <button
                        onClick={() => startEdit(h)}
                        style={styles.smallBtn}
                      >
                        Edit
                      </button>
                    )}

                    <button
                      onClick={() => deleteHabit(h.id)}
                      style={styles.dangerBtn}
                    >
                      Delete
                    </button>

                    <button
                      onClick={() => resetHabit(h.id)}
                      style={styles.mutedBtn}
                    >
                      Reset
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div style={{ height: 40 }} />
      </div>
    </div>
  );
}

/* =======================
   SMALL COMPONENTS
======================= */
function Header() {
  return (
    <div style={styles.header}>
      <h1 style={styles.title}>Tiny Habit Tracker</h1>
      <p style={styles.subtitle}>Build consistency, one day at a time</p>
    </div>
  );
}

function Stats({ analytics }) {
  return (
    <div style={styles.grid}>
      <Stat label="Habits" value={analytics.totalHabits} />
      <Stat label="Check-ins" value={analytics.totalCheckins} />
      <Stat
        label="Best streak"
        value={`${analytics.longestStreak} 🔥`}
      />
      <Stat label="Consistency" value={`${analytics.consistency}%`} />
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statLabel}>{label}</div>
      <div style={styles.statValue}>{value}</div>
    </div>
  );
}

/* =======================
   STYLES (unchanged core)
======================= */
const styles = {
  page: {
    background: "#0b1220",
    minHeight: "100vh",
    padding: 14,
    color: "white",
    fontSize: 14,
  },
  container: { maxWidth: 520, margin: "0 auto" },
  header: { paddingTop: 10, paddingBottom: 10 },
  title: { margin: 0, fontSize: 22 },
  subtitle: { margin: 0, color: "#94a3b8", fontSize: 13 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: 8,
    margin: "12px 0",
  },
  statCard: {
    background: "#111827",
    padding: 10,
    borderRadius: 12,
    border: "1px solid #1f2937",
  },
  statLabel: { fontSize: 11, color: "#94a3b8" },
  statValue: { fontSize: 16, fontWeight: "bold" },
  inputRow: { display: "flex", gap: 8, marginBottom: 12 },
  input: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    border: "1px solid #334155",
    background: "#111827",
    color: "white",
  },
  primaryBtn: {
    padding: "12px 14px",
    borderRadius: 12,
    background: "#2563eb",
    color: "white",
    border: "none",
  },
  list: { display: "grid", gap: 10 },
  card: {
    background: "#111827",
    border: "1px solid #1f2937",
    borderRadius: 14,
    padding: 14,
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
  },
  habitName: { fontSize: 15 },
  badge: (s) => ({
    background: s > 0 ? "#22c55e" : "#334155",
    padding: "4px 10px",
    borderRadius: 999,
    fontSize: 12,
  }),
  checkBtn: {
    width: "100%",
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    background: "#3b82f6",
    border: "none",
    color: "white",
  },
  heatmapWrap: { marginTop: 10 },
  heatmapLabel: { fontSize: 11, color: "#64748b" },
  heatmap: { display: "flex", gap: 3, flexWrap: "wrap" },
  menu: { marginTop: 10 },
  menuBox: { display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" },
  ghostBtn: {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #334155",
    background: "transparent",
    color: "#cbd5e1",
  },
  smallBtn: {
    padding: "8px 10px",
    borderRadius: 10,
    background: "#6366f1",
    border: "none",
    color: "white",
  },
  dangerBtn: {
    padding: "8px 10px",
    borderRadius: 10,
    background: "#ef4444",
    border: "none",
    color: "white",
  },
  mutedBtn: {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #475569",
    background: "transparent",
    color: "#94a3b8",
  },
  editInput: {
    padding: 10,
    borderRadius: 10,
    border: "1px solid #475569",
    background: "#0b1220",
    color: "white",
    width: "60%",
  },
};