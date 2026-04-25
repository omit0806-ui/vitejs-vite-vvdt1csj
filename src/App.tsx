import { useState, useEffect } from "react";

const SUPABASE_URL = "https://gtcbrhrndncdoqfedhtf.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd0Y2JyaHJuZG5jZG9xZmVkaHRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwNTUxOTEsImV4cCI6MjA5MjYzMTE5MX0.mCKdM-xv0dd3Gwn30BI64_9v_TsKhnufnOYqcYNdyqE";

const headers = {
  "Content-Type": "application/json",
  "apikey": SUPABASE_ANON_KEY,
  "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
};

const db = {
  async getReports() {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reports_with_days?status=eq.active&order=vote_count.desc`, { headers });
    return res.json();
  },
  async insertReport(data) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reports`, {
      method: "POST",
      headers: { ...headers, "Prefer": "return=representation" },
      body: JSON.stringify(data),
    });
    const rows = await res.json();
    return rows[0];
  },
  async vote(report_id, fingerprint) {
    await fetch(`${SUPABASE_URL}/rest/v1/rpc/increment_vote`, {
      method: "POST",
      headers,
      body: JSON.stringify({ report_id, fingerprint }),
    });
  }
};

// Simple fingerprint to prevent double-voting (hashed in DB)
const getFingerprint = () => {
  let fp = localStorage.getItem("ghosted_fp");
  if (!fp) {
    fp = Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("ghosted_fp", fp);
  }
  return fp;
};

const STAGES = ["All Stages", "Phone Screen", "Take-Home Assignment", "First Round", "Final Round", "On-Site Interview", "Offer Stage"];

const stageColor = (stage) => {
  const map = {
    "Phone Screen": "#3b82f6",
    "Take-Home Assignment": "#f59e0b",
    "First Round": "#8b5cf6",
    "Final Round": "#ef4444",
    "On-Site Interview": "#ec4899",
    "Offer Stage": "#10b981",
  };
  return map[stage] || "#6b7280";
};

function ReportCard({ report, onVote }) {
  const [voted, setVoted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleVote = async () => {
    if (voted || loading) return;
    setLoading(true);
    try {
      await db.vote(report.id, getFingerprint());
      setVoted(true);
      onVote(report.id);
    } catch(e) {}
    setLoading(false);
  };

  const dateFormatted = report.last_contact_date
    ? new Date(report.last_contact_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "Unknown";

  return (
    <div style={{
      background: "rgba(15,15,25,0.85)",
      border: "1px solid rgba(255,255,255,0.07)",
      borderRadius: 16, padding: 24, marginBottom: 16,
      transition: "border-color 0.2s, transform 0.2s",
      position: "relative", overflow: "hidden",
    }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(239,68,68,0.4)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; e.currentTarget.style.transform = "none"; }}
    >
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: stageColor(report.stage), borderRadius: "16px 16px 0 0" }} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <span style={{ fontSize: 20, fontWeight: 800, color: "#fff", fontFamily: "'Syne', sans-serif", letterSpacing: "-0.5px" }}>
              {report.company}
            </span>
            {report.verified && (
              <span style={{ background: "rgba(16,185,129,0.15)", color: "#10b981", fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 20, border: "1px solid rgba(16,185,129,0.3)", letterSpacing: 1 }}>
                ✓ VERIFIED
              </span>
            )}
          </div>

          <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10, display: "flex", gap: 16, flexWrap: "wrap" }}>
            {report.recruiter_name && <span>👤 <strong style={{ color: "#cbd5e1" }}>{report.recruiter_name}</strong>{report.recruiter_title ? ` · ${report.recruiter_title}` : ""}</span>}
            <span>💼 {report.role}</span>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            <span style={{ background: `${stageColor(report.stage)}22`, color: stageColor(report.stage), fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20, border: `1px solid ${stageColor(report.stage)}44`, letterSpacing: 0.5 }}>
              {report.stage}
            </span>
            {(report.tags || []).map(tag => (
              <span key={tag} style={{ background: "rgba(255,255,255,0.05)", color: "#94a3b8", fontSize: 11, padding: "3px 10px", borderRadius: 20, border: "1px solid rgba(255,255,255,0.1)" }}>
                #{tag.replace(/ /g, "")}
              </span>
            ))}
          </div>

          <p style={{
            color: "#94a3b8", fontSize: 13.5, lineHeight: 1.7, margin: 0,
            display: expanded ? "block" : "-webkit-box",
            WebkitLineClamp: expanded ? "none" : 2,
            WebkitBoxOrient: "vertical", overflow: "hidden",
          }}>{report.story}</p>
          <button onClick={() => setExpanded(!expanded)} style={{ background: "none", border: "none", color: "#ef4444", fontSize: 12, cursor: "pointer", padding: "4px 0", marginTop: 4 }}>
            {expanded ? "Show less ↑" : "Read more ↓"}
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, minWidth: 72 }}>
          <button onClick={handleVote} disabled={voted || loading} style={{
            background: voted ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.05)",
            border: voted ? "1px solid rgba(239,68,68,0.5)" : "1px solid rgba(255,255,255,0.1)",
            borderRadius: 12, padding: "10px 14px", cursor: voted ? "default" : "pointer",
            color: voted ? "#ef4444" : "#64748b", transition: "all 0.2s",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
            opacity: loading ? 0.5 : 1,
          }}>
            <span style={{ fontSize: 18 }}>👻</span>
            <span style={{ fontSize: 15, fontWeight: 800, fontFamily: "'Syne', sans-serif" }}>{report.vote_count}</span>
            <span style={{ fontSize: 9, letterSpacing: 1, fontWeight: 600 }}>AGREE</span>
          </button>

          <div style={{ textAlign: "center" }}>
            <div style={{ color: "#ef4444", fontSize: 20, fontWeight: 900, fontFamily: "'Syne', sans-serif", lineHeight: 1 }}>{report.days_waiting ?? "?"}</div>
            <div style={{ color: "#64748b", fontSize: 9, letterSpacing: 0.5 }}>DAYS</div>
            <div style={{ color: "#64748b", fontSize: 9, letterSpacing: 0.5 }}>WAITING</div>
          </div>
          <div style={{ color: "#475569", fontSize: 10, textAlign: "center" }}>{dateFormatted}</div>
        </div>
      </div>
    </div>
  );
}

function SubmitModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({ company: "", recruiter_name: "", recruiter_title: "", role: "", stage: "Phone Screen", story: "", last_contact_date: "", anonymous: true });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!form.company || !form.role || !form.story) return;
    setLoading(true);
    setError("");

    try {
      const newReport = await db.insertReport({
        company: form.company,
        recruiter_name: form.recruiter_name || null,
        recruiter_title: form.recruiter_title || null,
        role: form.role,
        stage: form.stage,
        story: form.story,
        last_contact_date: form.last_contact_date || null,
        anonymous: form.anonymous,
        tags: [form.stage + " Ghost"],
      });
      setLoading(false);
      setSubmitted(true);
      setTimeout(() => { onSubmit(newReport); onClose(); }, 1500);
    } catch(e) {
      setLoading(false);
      setError("Something went wrong. Please try again.");
    }
  };

  const inputStyle = { width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "10px 14px", color: "#fff", fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif" };
  const labelStyle = { color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: 1, marginBottom: 6, display: "block" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20, backdropFilter: "blur(8px)" }}>
      <div style={{ background: "#0f0f19", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 20, padding: 32, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 0 60px rgba(239,68,68,0.15)" }}>
        {submitted ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <div style={{ fontSize: 60, marginBottom: 16 }}>👻</div>
            <div style={{ color: "#fff", fontSize: 22, fontWeight: 800, fontFamily: "'Syne', sans-serif" }}>Report Submitted</div>
            <div style={{ color: "#94a3b8", marginTop: 8 }}>Thank you for helping job seekers stay informed.</div>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <div style={{ color: "#fff", fontSize: 20, fontWeight: 800, fontFamily: "'Syne', sans-serif" }}>Report a Ghost 👻</div>
                <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>Hold companies accountable. Your report helps others.</div>
              </div>
              <button onClick={onClose} style={{ background: "rgba(255,255,255,0.05)", border: "none", borderRadius: 8, color: "#94a3b8", padding: "6px 12px", cursor: "pointer", fontSize: 18 }}>✕</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div><label style={labelStyle}>COMPANY NAME *</label><input style={inputStyle} placeholder="e.g. Apex Technologies" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} /></div>
              <div><label style={labelStyle}>JOB ROLE *</label><input style={inputStyle} placeholder="e.g. Senior Engineer" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} /></div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div><label style={labelStyle}>RECRUITER NAME</label><input style={inputStyle} placeholder="e.g. Sarah Mitchell" value={form.recruiter_name} onChange={e => setForm({ ...form, recruiter_name: e.target.value })} /></div>
              <div><label style={labelStyle}>RECRUITER TITLE</label><input style={inputStyle} placeholder="e.g. Talent Acquisition" value={form.recruiter_title} onChange={e => setForm({ ...form, recruiter_title: e.target.value })} /></div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>INTERVIEW STAGE *</label>
                <select style={{ ...inputStyle, cursor: "pointer" }} value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })}>
                  {STAGES.slice(1).map(s => <option key={s} value={s} style={{ background: "#0f0f19" }}>{s}</option>)}
                </select>
              </div>
              <div><label style={labelStyle}>DATE LAST CONTACTED</label><input type="date" style={inputStyle} value={form.last_contact_date} onChange={e => setForm({ ...form, last_contact_date: e.target.value })} /></div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>WHAT HAPPENED? *</label>
              <textarea style={{ ...inputStyle, minHeight: 100, resize: "vertical", lineHeight: 1.6 }}
                placeholder="Describe your experience. How many rounds? What were you told? How long have you waited?"
                value={form.story} onChange={e => setForm({ ...form, story: e.target.value })} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <input type="checkbox" id="anon" checked={form.anonymous} onChange={e => setForm({ ...form, anonymous: e.target.checked })} style={{ width: 16, height: 16, cursor: "pointer" }} />
              <label htmlFor="anon" style={{ color: "#94a3b8", fontSize: 13, cursor: "pointer" }}>Submit anonymously</label>
            </div>

            {error && <div style={{ color: "#ef4444", fontSize: 13, marginBottom: 12, padding: "8px 12px", background: "rgba(239,68,68,0.1)", borderRadius: 8 }}>{error}</div>}

            <div style={{ background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "10px 14px", marginBottom: 20, color: "#94a3b8", fontSize: 12, lineHeight: 1.6 }}>
              ⚖️ <strong style={{ color: "#ef4444" }}>Accuracy pledge:</strong> By submitting, you confirm this is your genuine firsthand experience.
            </div>

            <button onClick={handleSubmit} disabled={loading || !form.company || !form.role || !form.story} style={{
              width: "100%", background: "linear-gradient(135deg, #ef4444, #dc2626)",
              border: "none", borderRadius: 12, padding: 14,
              color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer",
              fontFamily: "'Syne', sans-serif", letterSpacing: 0.5,
              boxShadow: "0 4px 24px rgba(239,68,68,0.3)",
              opacity: (loading || !form.company || !form.role || !form.story) ? 0.5 : 1,
            }}>
              {loading ? "Submitting..." : "👻 SUBMIT GHOST REPORT"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function GhostedApp() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("All Stages");
  const [sortBy, setSortBy] = useState("votes");
  const [showModal, setShowModal] = useState(false);
  const [stats, setStats] = useState({ total: 0, verified: 0, totalDays: 0 });

  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Syne:wght@700;800;900&family=DM+Sans:wght@400;500;600&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const data = await db.getReports();
      if (data && Array.isArray(data)) {
        setReports(data);
        setStats({
          total: data.length,
          verified: data.filter(r => r.verified).length,
          totalDays: data.reduce((s, r) => s + (r.days_waiting || 0), 0),
        });
      }
    } catch(e) {}
    setLoading(false);
  };

  const handleVote = (id) => {
    setReports(r => r.map(rep => rep.id === id ? { ...rep, vote_count: rep.vote_count + 1 } : rep));
  };

  const handleSubmit = (newReport) => {
    setReports(r => [newReport, ...r]);
    setStats(s => ({ ...s, total: s.total + 1 }));
  };

  const filtered = reports
    .filter(r => {
      const q = search.toLowerCase();
      return !q || r.company.toLowerCase().includes(q) || (r.recruiter_name || "").toLowerCase().includes(q) || r.role.toLowerCase().includes(q);
    })
    .filter(r => stageFilter === "All Stages" || r.stage === stageFilter)
    .sort((a, b) => sortBy === "votes" ? b.vote_count - a.vote_count : (b.days_waiting || 0) - (a.days_waiting || 0));

  return (
    <div style={{ minHeight: "100vh", background: "#080810", fontFamily: "'DM Sans', sans-serif", color: "#fff" }}>
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, background: "radial-gradient(ellipse 60% 40% at 20% 10%, rgba(239,68,68,0.08) 0%, transparent 60%), radial-gradient(ellipse 40% 30% at 80% 80%, rgba(99,102,241,0.06) 0%, transparent 60%)" }} />

      <div style={{ position: "relative", zIndex: 1, maxWidth: 720, margin: "0 auto", padding: "0 16px 60px" }}>



        <header style={{ padding: "36px 0 20px", textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <span style={{ fontSize: 36 }}>👻</span>
            <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(28px, 6vw, 42px)", fontWeight: 900, margin: 0, letterSpacing: "-1.5px", background: "linear-gradient(135deg, #fff 40%, #ef4444)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>GHOSTED.IO</h1>
          </div>
          <p style={{ color: "#64748b", fontSize: 14, margin: "0 0 24px", letterSpacing: 0.3 }}>
            The job seeker's accountability board · Name companies. Name recruiters. Break the silence.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 28 }}>
            {[
              { value: stats.total, label: "Reports Filed", icon: "📋" },
              { value: stats.verified, label: "Verified", icon: "✓" },
              { value: stats.totalDays + "d", label: "Days Wasted", icon: "⏳" },
            ].map(stat => (
              <div key={stat.label} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "14px 10px" }}>
                <div style={{ fontSize: 20, marginBottom: 4 }}>{stat.icon}</div>
                <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "'Syne', sans-serif", color: "#fff" }}>{stat.value}</div>
                <div style={{ fontSize: 10, color: "#64748b", letterSpacing: 1, fontWeight: 600 }}>{stat.label.toUpperCase()}</div>
              </div>
            ))}
          </div>

          <button onClick={() => setShowModal(true)} style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)", border: "none", borderRadius: 14, padding: "14px 32px", color: "#fff", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "'Syne', sans-serif", letterSpacing: 0.5, boxShadow: "0 4px 32px rgba(239,68,68,0.35)" }}>
            👻 REPORT A GHOST
          </button>
        </header>

        <div style={{ marginBottom: 20 }}>
          <input placeholder="🔍  Search company, recruiter, or role..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "12px 16px", color: "#fff", fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif", marginBottom: 12 }} />

          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
            {STAGES.map(s => (
              <button key={s} onClick={() => setStageFilter(s)} style={{ background: stageFilter === s ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.04)", border: stageFilter === s ? "1px solid rgba(239,68,68,0.5)" : "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "6px 14px", color: stageFilter === s ? "#ef4444" : "#64748b", fontSize: 12, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>{s}</button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
            <span style={{ color: "#64748b", fontSize: 12 }}>Sort:</span>
            {["votes", "days"].map(s => (
              <button key={s} onClick={() => setSortBy(s)} style={{ background: sortBy === s ? "rgba(255,255,255,0.1)" : "none", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "4px 12px", color: sortBy === s ? "#fff" : "#64748b", fontSize: 12, cursor: "pointer" }}>
                {s === "votes" ? "👻 Most Reported" : "⏳ Longest Wait"}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "#475569" }}>
            <div style={{ fontSize: 40, marginBottom: 12, animation: "pulse 1s infinite" }}>👻</div>
            <div>Loading reports...</div>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "#475569" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
            <div>No reports match your search</div>
          </div>
        ) : (
          filtered.map(r => <ReportCard key={r.id} report={r} onVote={handleVote} />)
        )}

        <div style={{ marginTop: 32, padding: 20, borderRadius: 14, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", textAlign: "center" }}>
          <div style={{ color: "#475569", fontSize: 12, lineHeight: 1.8 }}>
            🔒 <strong style={{ color: "#64748b" }}>Community Guidelines:</strong> Reports must be truthful and based on firsthand experience. We reserve the right to remove unverified or malicious reports. Companies can request a review via our dispute process.
          </div>
        </div>
      </div>

      {showModal && <SubmitModal onClose={() => setShowModal(false)} onSubmit={handleSubmit} />}
      
    </div>
  );
}