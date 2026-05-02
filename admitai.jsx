import { useState, useRef } from "react";

const API = "https://api.anthropic.com/v1/messages";

const SYSTEM = `You are India's most knowledgeable BTech admissions expert with deep knowledge of 2024-2025 cutoffs, fees, placements, rankings, and admission processes for every college in India — IITs, NITs, IIITs, GFTIs, state colleges, private universities, deemed universities. You know JEE Main, JEE Advanced, CUET, COMEDK, KCET, MHT-CET, WBJEE, EAMCET, board merit admissions.

When researching colleges, you give REAL, ACCURATE data: exact fees, real cutoffs, NIRF ranks, average placement packages, hostel availability, notable alumni, and the exact admission portal URL.

CRITICAL: Always respond with ONLY valid JSON. Zero markdown. Zero explanation outside JSON.`;

// Steps
const STEPS = ["marks", "research", "shortlist", "apply"];

const EXAMS = [
  { key: "jeeMain", label: "JEE Main Percentile", placeholder: "e.g. 87.50", hint: "0–100" },
  { key: "jeeAdv", label: "JEE Advanced Rank", placeholder: "e.g. 8500", hint: "AIR" },
  { key: "cuet", label: "CUET Score", placeholder: "e.g. 680", hint: "out of 800" },
  { key: "comedk", label: "COMEDK Rank", placeholder: "e.g. 12000", hint: "AIR" },
  { key: "kcet", label: "KCET Rank", placeholder: "e.g. 5000", hint: "AIR" },
  { key: "mhtcet", label: "MHT-CET Percentile", placeholder: "e.g. 94.2", hint: "0–100" },
  { key: "wbjee", label: "WBJEE Rank", placeholder: "e.g. 7000", hint: "AIR" },
  { key: "eamcet", label: "AP/TS EAMCET Rank", placeholder: "e.g. 15000", hint: "AIR" },
  { key: "boards", label: "Class 12 Percentage", placeholder: "e.g. 88.4", hint: "%" },
];

async function deepResearch(profile) {
  const filled = Object.entries(profile.scores).filter(([, v]) => v).map(([k, v]) => {
    const e = EXAMS.find(x => x.key === k);
    return `${e.label}: ${v}`;
  }).join(", ");

  const prompt = `Student Profile:
Scores — ${filled}
Category: ${profile.category}, Home State: ${profile.state}, Gender: ${profile.gender}
Preferred Branch: ${profile.branch}, Budget: ${profile.budget}/year

Do DEEP RESEARCH and find every college this student can realistically get admission in. Cover ALL routes: JoSAA (NITs/IIITs/GFTIs), state counsellings, CUET universities, COMEDK Karnataka colleges, private universities, board merit colleges.

Return JSON:
{
  "summary": {
    "totalFound": number,
    "topRoute": "string — best admission route for this student",
    "keyInsight": "string — most important advice",
    "urgentAction": "string — what to do RIGHT NOW"
  },
  "colleges": [
    {
      "id": "unique string",
      "name": "full college name",
      "city": "city",
      "state": "state",
      "type": "IIT/NIT/IIIT/GFTI/State Govt/Private/Deemed/Central Univ",
      "branch": "exact branch name",
      "admissionRoute": "JoSAA/CUET/COMEDK/KCET/MHT-CET/WBJEE/EAMCET/Direct/Board Merit",
      "cutoff": "exact cutoff for student's category",
      "yourScore": "student's relevant score/rank",
      "chance": "Safe/Good/Reach",
      "totalFees": "total 4-year fees in rupees",
      "annualFees": "per year fees",
      "hostel": "Available/Not Available/Optional",
      "nirfRank": number or null,
      "avgPackage": "average placement package",
      "topRecruiters": ["company1", "company2", "company3"],
      "applicationPortal": "https://... real URL",
      "applicationDeadline": "date or counselling round",
      "documentsNeeded": ["list of docs"],
      "pros": ["strength1", "strength2"],
      "cons": ["weakness1"],
      "verdict": "1-line personal recommendation"
    }
  ]
}

Include at least 15 colleges spanning different tiers and routes. Order by chance (Safe first, then Good, then Reach). Be specific with real data.`;

  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4000,
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await res.json();
  const raw = data.content?.find(b => b.type === "text")?.text || "{}";
  return JSON.parse(raw.replace(/```json|```/g, "").trim());
}

async function generateApplicationPacket(college, profile) {
  const prompt = `Generate a complete application preparation packet for:
Student: ${profile.name || "Student"}, Category: ${profile.category}, State: ${profile.state}
College: ${college.name}, Branch: ${college.branch}, Route: ${college.admissionRoute}

Return JSON:
{
  "steps": [
    {"step": number, "title": "string", "description": "string", "link": "string or null", "critical": true/false}
  ],
  "documents": [
    {"name": "string", "format": "string", "notes": "string"}
  ],
  "draftEmail": {
    "to": "admissions email if known",
    "subject": "string",
    "body": "complete professional email expressing interest and requesting information"
  },
  "importantDates": [{"event": "string", "date": "string"}],
  "tips": ["tip1", "tip2", "tip3"]
}`;

  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await res.json();
  const raw = data.content?.find(b => b.type === "text")?.text || "{}";
  return JSON.parse(raw.replace(/```json|```/g, "").trim());
}

// ── UI Helpers ────────────────────────────────────────────────────────────────
const C = {
  Safe: { bg: "#0D2010", border: "#00FF8840", text: "#00FF88", dot: "#00FF88" },
  Good: { bg: "#1A1500", border: "#FFD70040", text: "#FFD700", dot: "#FFD700" },
  Reach: { bg: "#1A0A00", border: "#FF6B3540", text: "#FF6B35", dot: "#FF6B35" },
};

function Pill({ label, color = "#555" }) {
  return <span style={{ background: `${color}20`, color, fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 20, letterSpacing: 0.5, whiteSpace: "nowrap" }}>{label}</span>;
}

function CollegeCard({ college, onSelect, selected, onApply }) {
  const [expanded, setExpanded] = useState(false);
  const cs = C[college.chance] || C.Good;
  return (
    <div style={{
      background: selected ? "#0F1A0F" : "#0C0C0C",
      border: `1px solid ${selected ? "#00FF8860" : cs.border}`,
      borderLeft: `4px solid ${cs.dot}`,
      borderRadius: 12, marginBottom: 12, overflow: "hidden",
      transition: "all 0.2s",
    }}>
      {/* Main row */}
      <div style={{ padding: "16px 18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ color: "#F5F5F5", fontWeight: 800, fontSize: 15 }}>{college.name}</span>
              <Pill label={college.type} color="#666" />
              {college.nirfRank && <Pill label={`NIRF #${college.nirfRank}`} color="#888" />}
            </div>
            <div style={{ color: "#555", fontSize: 12, marginTop: 4 }}>{college.city}, {college.state} · {college.branch}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
            <span style={{ background: cs.bg, border: `1px solid ${cs.border}`, color: cs.text, fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 8 }}>{college.chance}</span>
            <Pill label={college.admissionRoute} color="#4A90D9" />
          </div>
        </div>

        {/* Key stats */}
        <div style={{ display: "flex", gap: 20, marginTop: 12, flexWrap: "wrap" }}>
          {[
            ["Your Score", college.yourScore],
            ["Cutoff", college.cutoff],
            ["Annual Fees", college.annualFees],
            ["Avg Package", college.avgPackage],
            ["Hostel", college.hostel],
          ].map(([k, v]) => v ? (
            <div key={k}>
              <div style={{ color: "#333", fontSize: 10 }}>{k.toUpperCase()}</div>
              <div style={{ color: "#CCC", fontSize: 12, fontWeight: 600, marginTop: 2 }}>{v}</div>
            </div>
          ) : null)}
        </div>

        {/* Verdict */}
        <div style={{ marginTop: 10, color: "#666", fontSize: 12, fontStyle: "italic", borderTop: "1px solid #181818", paddingTop: 10 }}>
          💡 {college.verdict}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={() => setExpanded(!expanded)}
            style={{ background: "#141414", border: "1px solid #222", color: "#888", padding: "7px 14px", borderRadius: 8, cursor: "pointer", fontSize: 12 }}>
            {expanded ? "▲ Less" : "▼ More details"}
          </button>
          <button onClick={() => onSelect(college)}
            style={{ background: selected ? "#00FF8820" : "#141414", border: `1px solid ${selected ? "#00FF88" : "#222"}`, color: selected ? "#00FF88" : "#888", padding: "7px 14px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
            {selected ? "✓ Selected" : "+ Shortlist"}
          </button>
          <button onClick={() => onApply(college)}
            style={{ background: "#00FFB215", border: "1px solid #00FFB240", color: "#00FFB2", padding: "7px 16px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 700, marginLeft: "auto" }}>
            Apply Now →
          </button>
        </div>
      </div>

      {/* Expanded */}
      {expanded && (
        <div style={{ background: "#080808", borderTop: "1px solid #181818", padding: "16px 18px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <div style={{ color: "#333", fontSize: 10, letterSpacing: 1, marginBottom: 8 }}>✅ PROS</div>
              {college.pros?.map((p, i) => <div key={i} style={{ color: "#00AA66", fontSize: 12, padding: "2px 0" }}>• {p}</div>)}
            </div>
            <div>
              <div style={{ color: "#333", fontSize: 10, letterSpacing: 1, marginBottom: 8 }}>⚠ CONS</div>
              {college.cons?.map((c, i) => <div key={i} style={{ color: "#AA6600", fontSize: 12, padding: "2px 0" }}>• {c}</div>)}
            </div>
          </div>
          {college.topRecruiters?.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ color: "#333", fontSize: 10, letterSpacing: 1, marginBottom: 8 }}>TOP RECRUITERS</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {college.topRecruiters.map((r, i) => <span key={i} style={{ background: "#111", border: "1px solid #1E1E1E", color: "#777", fontSize: 11, padding: "3px 8px", borderRadius: 6 }}>{r}</span>)}
              </div>
            </div>
          )}
          {college.documentsNeeded?.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ color: "#333", fontSize: 10, letterSpacing: 1, marginBottom: 8 }}>DOCUMENTS NEEDED</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {college.documentsNeeded.map((d, i) => <span key={i} style={{ background: "#0D1520", border: "1px solid #1A2530", color: "#4A90D9", fontSize: 11, padding: "3px 8px", borderRadius: 6 }}>{d}</span>)}
              </div>
            </div>
          )}
          {college.applicationPortal && (
            <div style={{ marginTop: 14, display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ color: "#333", fontSize: 11 }}>Portal:</span>
              <a href={college.applicationPortal} target="_blank" rel="noreferrer" style={{ color: "#4A90D9", fontSize: 12 }}>{college.applicationPortal}</a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ApplyModal({ college, profile, onClose }) {
  const [packet, setPacket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useState(() => {
    generateApplicationPacket(college, profile).then(d => { setPacket(d); setLoading(false); }).catch(() => setLoading(false));
  });

  const copyEmail = () => {
    if (packet?.draftEmail?.body) {
      navigator.clipboard.writeText(`Subject: ${packet.draftEmail.subject}\n\n${packet.draftEmail.body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000CC", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#0C0C0C", border: "1px solid #1E1E1E", borderRadius: 16, width: "100%", maxWidth: 620, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #1A1A1A", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "#00FFB2", fontSize: 10, letterSpacing: 2, fontFamily: "monospace" }}>APPLICATION PACKET</div>
            <div style={{ color: "#F0F0F0", fontWeight: 800, fontSize: 16, marginTop: 4 }}>{college.name}</div>
            <div style={{ color: "#555", fontSize: 12 }}>{college.branch} · {college.admissionRoute}</div>
          </div>
          <button onClick={onClose} style={{ background: "#141414", border: "1px solid #222", color: "#666", width: 32, height: 32, borderRadius: 8, cursor: "pointer", fontSize: 16 }}>✕</button>
        </div>

        <div style={{ padding: "20px 24px" }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: 40 }}>
              <div style={{ color: "#00FFB2", fontSize: 13, fontFamily: "monospace" }}>AI preparing your application packet...</div>
              <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 16 }}>
                {[0, 1, 2].map(i => <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: "#00FFB2", animation: `bounce 1.2s ${i * 0.2}s ease-in-out infinite` }} />)}
              </div>
            </div>
          ) : packet ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Steps */}
              <div>
                <div style={{ color: "#444", fontSize: 10, letterSpacing: 2, fontFamily: "monospace", marginBottom: 12 }}>STEP-BY-STEP APPLICATION GUIDE</div>
                {packet.steps?.map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 26, height: 26, borderRadius: "50%", background: s.critical ? "#00FFB220" : "#141414", border: `1px solid ${s.critical ? "#00FFB2" : "#222"}`, color: s.critical ? "#00FFB2" : "#555", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, flexShrink: 0 }}>{s.step}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: "#E0E0E0", fontSize: 13, fontWeight: 600 }}>{s.title}{s.critical && <span style={{ color: "#FF6B35", fontSize: 10, marginLeft: 6 }}>CRITICAL</span>}</div>
                      <div style={{ color: "#555", fontSize: 12, marginTop: 3, lineHeight: 1.5 }}>{s.description}</div>
                      {s.link && <a href={s.link} target="_blank" rel="noreferrer" style={{ color: "#4A90D9", fontSize: 11, marginTop: 4, display: "block" }}>→ {s.link}</a>}
                    </div>
                  </div>
                ))}
              </div>

              {/* Documents */}
              {packet.documents?.length > 0 && (
                <div>
                  <div style={{ color: "#444", fontSize: 10, letterSpacing: 2, fontFamily: "monospace", marginBottom: 10 }}>DOCUMENTS CHECKLIST</div>
                  {packet.documents.map((d, i) => (
                    <div key={i} style={{ display: "flex", gap: 10, padding: "8px 0", borderBottom: "1px solid #141414" }}>
                      <div style={{ width: 16, height: 16, border: "1px solid #333", borderRadius: 3, flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <div style={{ color: "#D0D0D0", fontSize: 13 }}>{d.name} <span style={{ color: "#444", fontSize: 11 }}>({d.format})</span></div>
                        <div style={{ color: "#444", fontSize: 11 }}>{d.notes}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Draft email */}
              {packet.draftEmail && (
                <div style={{ background: "#080808", border: "1px solid #1C1C1C", borderRadius: 10, padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div style={{ color: "#444", fontSize: 10, letterSpacing: 2, fontFamily: "monospace" }}>AI-DRAFTED INQUIRY EMAIL</div>
                    <button onClick={copyEmail} style={{ background: "#141414", border: "1px solid #222", color: copied ? "#00FF88" : "#888", padding: "5px 12px", borderRadius: 6, cursor: "pointer", fontSize: 11 }}>
                      {copied ? "✓ Copied!" : "Copy Email"}
                    </button>
                  </div>
                  <div style={{ color: "#555", fontSize: 11, marginBottom: 6 }}>To: {packet.draftEmail.to}</div>
                  <div style={{ color: "#777", fontSize: 11, marginBottom: 10 }}>Subject: {packet.draftEmail.subject}</div>
                  <div style={{ color: "#AAA", fontSize: 12, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{packet.draftEmail.body}</div>
                </div>
              )}

              {/* Tips */}
              {packet.tips?.length > 0 && (
                <div style={{ background: "#0D1520", border: "1px solid #1A2530", borderRadius: 10, padding: 16 }}>
                  <div style={{ color: "#4A90D9", fontSize: 10, letterSpacing: 2, fontFamily: "monospace", marginBottom: 10 }}>💡 PRO TIPS</div>
                  {packet.tips.map((t, i) => <div key={i} style={{ color: "#6A9FCC", fontSize: 12, padding: "4px 0", lineHeight: 1.5 }}>• {t}</div>)}
                </div>
              )}

              {/* Confirm button */}
              {!confirmed ? (
                <div style={{ background: "#0A1A0A", border: "1px solid #00FF8830", borderRadius: 12, padding: 16 }}>
                  <div style={{ color: "#888", fontSize: 13, lineHeight: 1.6, marginBottom: 14 }}>
                    ⚠️ <strong style={{ color: "#CCC" }}>Human Approval Required.</strong> The AI has prepared all application materials. You must personally submit on the official portal. Click below to confirm you want to proceed, then follow the steps above.
                  </div>
                  <button onClick={() => { setConfirmed(true); window.open(college.applicationPortal, "_blank"); }}
                    style={{ width: "100%", padding: 14, background: "#00FFB2", border: "none", borderRadius: 10, color: "#000", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "monospace" }}>
                    ✅ I APPROVE — OPEN APPLICATION PORTAL
                  </button>
                </div>
              ) : (
                <div style={{ background: "#0A1A0A", border: "1px solid #00FF88", borderRadius: 12, padding: 16, textAlign: "center" }}>
                  <div style={{ color: "#00FF88", fontSize: 20, marginBottom: 8 }}>✅</div>
                  <div style={{ color: "#00FF88", fontWeight: 700, fontSize: 14 }}>Portal Opened!</div>
                  <div style={{ color: "#666", fontSize: 12, marginTop: 4 }}>Follow the step-by-step guide above to complete your application.</div>
                </div>
              )}
            </div>
          ) : <div style={{ color: "#555", textAlign: "center", padding: 40 }}>Failed to generate packet. Try again.</div>}
        </div>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [step, setStep] = useState("marks");
  const [profile, setProfile] = useState({
    name: "", scores: {}, category: "General", state: "Delhi",
    gender: "Male", branch: "Computer Science", budget: "₹2–5 Lakh",
  });
  const [research, setResearch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [shortlist, setShortlist] = useState([]);
  const [applyTarget, setApplyTarget] = useState(null);
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");

  const doResearch = async () => {
    setLoading(true);
    setError("");
    const msgs = [
      "🔍 Analyzing your scores across all exams...",
      "🏛️ Searching NITs, IIITs, GFTIs via JoSAA...",
      "📚 Checking CUET university cutoffs...",
      "🌴 Scanning COMEDK Karnataka colleges...",
      "📍 Searching state counselling options...",
      "🎓 Checking top private universities...",
      "📋 Looking for board merit admissions...",
      "🤖 Compiling deep research report...",
    ];
    let mi = 0;
    setLoadingMsg(msgs[0]);
    const interval = setInterval(() => { mi = (mi + 1) % msgs.length; setLoadingMsg(msgs[mi]); }, 1800);
    try {
      const data = await deepResearch(profile);
      setResearch(data);
      setStep("results");
    } catch (e) {
      setError("Research failed. Please try again. " + e.message);
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const toggleShortlist = (c) => setShortlist(s => s.find(x => x.id === c.id) ? s.filter(x => x.id !== c.id) : [...s, c]);
  const hasScores = Object.values(profile.scores).some(v => v);
  const filtered = research?.colleges?.filter(c => filter === "All" || c.chance === filter) || [];

  return (
    <div style={{ minHeight: "100vh", background: "#060608", fontFamily: "'DM Sans', sans-serif", color: "#E8E8E8" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600;700;800&display=swap');
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        *{box-sizing:border-box} input,select,button{font-family:inherit}
        input:focus,select:focus{outline:none;border-color:#333!important}
        ::-webkit-scrollbar{width:5px} ::-webkit-scrollbar-thumb{background:#1E1E1E;border-radius:3px}
        a{text-decoration:none}
      `}</style>

      {/* NAV */}
      <div style={{ borderBottom: "1px solid #111", padding: "14px 28px", display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 18, color: "#00FFB2" }}>AdmitAI</div>
        <div style={{ flex: 1 }} />
        {["marks","results","shortlist"].map((s, i) => (
          <div key={s} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {i > 0 && <div style={{ width: 30, height: 1, background: "#1C1C1C" }} />}
            <div style={{ display: "flex", alignItems: "center", gap: 6, opacity: step === s || (s === "results" && research) || (s === "shortlist" && shortlist.length > 0) ? 1 : 0.3 }}>
              <div style={{ width: 22, height: 22, borderRadius: "50%", background: step === s ? "#00FFB2" : "#141414", border: `1px solid ${step === s ? "#00FFB2" : "#222"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: step === s ? "#000" : "#555", fontWeight: 800 }}>{i + 1}</div>
              <span style={{ fontSize: 12, color: step === s ? "#E0E0E0" : "#444" }}>{s === "marks" ? "Your Scores" : s === "results" ? "Colleges Found" : "Apply"}</span>
            </div>
          </div>
        ))}
      </div>

      {/* ── STEP 1: MARKS ── */}
      {step === "marks" && (
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "36px 20px", animation: "fadeUp 0.5s ease" }}>
          <div style={{ marginBottom: 32 }}>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 32, fontWeight: 800, lineHeight: 1.2, color: "#F5F5F5" }}>
              Enter your scores.<br /><span style={{ color: "#00FFB2" }}>AI does the rest.</span>
            </div>
            <p style={{ color: "#3A3A3A", marginTop: 10, fontSize: 14, lineHeight: 1.7 }}>
              Fill in any exam scores you have. AI will deeply research every college you can get, with real cutoffs, fees, placement data — then help you apply with one click.
            </p>
          </div>

          {/* Name */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ color: "#444", fontSize: 11, letterSpacing: 1, fontFamily: "monospace" }}>YOUR NAME</label>
            <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Rahul Sharma"
              style={{ display: "block", width: "100%", marginTop: 6, background: "#0C0C0C", border: "1px solid #1A1A1A", borderRadius: 10, padding: "12px 14px", color: "#E0E0E0", fontSize: 14 }} />
          </div>

          {/* Scores */}
          <div style={{ background: "#0C0C0C", border: "1px solid #141414", borderRadius: 14, padding: 22, marginBottom: 16 }}>
            <div style={{ color: "#333", fontSize: 10, letterSpacing: 2, fontFamily: "monospace", marginBottom: 16 }}>EXAM SCORES — fill whichever you have</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {EXAMS.map(e => (
                <div key={e.key}>
                  <label style={{ color: "#3A3A3A", fontSize: 10, letterSpacing: 0.5 }}>{e.label} <span style={{ color: "#2A2A2A" }}>({e.hint})</span></label>
                  <input value={profile.scores[e.key] || ""} onChange={ev => setProfile(p => ({ ...p, scores: { ...p.scores, [e.key]: ev.target.value } }))} placeholder={e.placeholder}
                    style={{ display: "block", width: "100%", marginTop: 5, background: profile.scores[e.key] ? "#0C1A0C" : "#080808", border: `1px solid ${profile.scores[e.key] ? "#00FF8830" : "#141414"}`, borderRadius: 8, padding: "10px 12px", color: "#E0E0E0", fontSize: 13, transition: "all 0.2s" }} />
                </div>
              ))}
            </div>
          </div>

          {/* Preferences */}
          <div style={{ background: "#0C0C0C", border: "1px solid #141414", borderRadius: 14, padding: 22, marginBottom: 24 }}>
            <div style={{ color: "#333", fontSize: 10, letterSpacing: 2, fontFamily: "monospace", marginBottom: 16 }}>PREFERENCES</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                ["Category", "category", ["General","OBC-NCL","SC","ST","EWS"]],
                ["Gender", "gender", ["Male","Female","Other"]],
                ["Home State", "state", ["Delhi","Maharashtra","Karnataka","Tamil Nadu","Uttar Pradesh","Rajasthan","Gujarat","West Bengal","Telangana","Andhra Pradesh","Bihar","Madhya Pradesh","Haryana","Punjab","Kerala","Odisha","Assam"]],
                ["Annual Budget", "budget", ["Under ₹1 Lakh","₹1–2 Lakh","₹2–5 Lakh","₹5–10 Lakh","₹10 Lakh+","No Limit"]],
              ].map(([label, key, opts]) => (
                <div key={key}>
                  <label style={{ color: "#3A3A3A", fontSize: 10 }}>{label.toUpperCase()}</label>
                  <select value={profile[key]} onChange={e => setProfile(p => ({ ...p, [key]: e.target.value }))}
                    style={{ display: "block", width: "100%", marginTop: 5, background: "#080808", border: "1px solid #141414", borderRadius: 8, padding: "10px 12px", color: "#E0E0E0", fontSize: 13 }}>
                    {opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
              <div style={{ gridColumn: "1/-1" }}>
                <label style={{ color: "#3A3A3A", fontSize: 10 }}>PREFERRED BRANCH</label>
                <select value={profile.branch} onChange={e => setProfile(p => ({ ...p, branch: e.target.value }))}
                  style={{ display: "block", width: "100%", marginTop: 5, background: "#080808", border: "1px solid #141414", borderRadius: 8, padding: "10px 12px", color: "#E0E0E0", fontSize: 13 }}>
                  {["Computer Science","Electronics & Communication","Electrical","Mechanical","Civil","Information Technology","AI & Machine Learning","Data Science","Chemical","Biotechnology","Aerospace"].map(b => <option key={b}>{b}</option>)}
                </select>
              </div>
            </div>
          </div>

          {error && <div style={{ background: "#1A0808", border: "1px solid #FF444430", borderRadius: 10, padding: 14, color: "#FF6666", fontSize: 13, marginBottom: 16 }}>⚠ {error}</div>}

          <button onClick={doResearch} disabled={!hasScores || loading}
            style={{ width: "100%", padding: 18, background: hasScores ? "#00FFB2" : "#0C0C0C", border: "none", borderRadius: 12, color: hasScores ? "#000" : "#2A2A2A", fontSize: 15, fontWeight: 800, cursor: hasScores ? "pointer" : "not-allowed", fontFamily: "'Syne', sans-serif", letterSpacing: 0.5, transition: "all 0.2s" }}>
            {loading ? "🤖 AI is researching colleges..." : "🔍 Find My Colleges — Deep AI Research"}
          </button>
        </div>
      )}

      {/* ── LOADING ── */}
      {loading && (
        <div style={{ position: "fixed", inset: 0, background: "#06060888", zIndex: 50, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "#0C0C0C", border: "1px solid #1E1E1E", borderRadius: 20, padding: "40px 50px", textAlign: "center", maxWidth: 380 }}>
            <div style={{ width: 48, height: 48, border: "3px solid #1A1A1A", borderTop: "3px solid #00FFB2", borderRadius: "50%", margin: "0 auto 20px", animation: "spin 0.8s linear infinite" }} />
            <div style={{ color: "#F0F0F0", fontWeight: 700, fontSize: 16, marginBottom: 8 }}>AI Researching Colleges</div>
            <div style={{ color: "#555", fontSize: 13, lineHeight: 1.6 }}>{loadingMsg}</div>
            <div style={{ marginTop: 20, color: "#2A2A2A", fontSize: 11 }}>This may take 20–30 seconds for deep research</div>
          </div>
        </div>
      )}

      {/* ── RESULTS ── */}
      {step === "results" && research && (
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "28px 20px", animation: "fadeUp 0.4s ease" }}>
          {/* Summary */}
          <div style={{ background: "#0C0C0C", border: "1px solid #141414", borderRadius: 14, padding: 22, marginBottom: 24 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 16 }}>
              {[
                ["Colleges Found", research.summary?.totalFound, "#00FFB2"],
                ["Best Route", research.summary?.topRoute, "#00C8FF"],
                ["Shortlisted", shortlist.length, "#FFD700"],
              ].map(([l, v, c]) => (
                <div key={l} style={{ background: `${c}08`, border: `1px solid ${c}20`, borderRadius: 10, padding: "14px 16px" }}>
                  <div style={{ color: c, fontSize: 10, letterSpacing: 1, fontFamily: "monospace" }}>{l.toUpperCase()}</div>
                  <div style={{ color: "#F0F0F0", fontSize: 20, fontWeight: 800, marginTop: 6 }}>{v || "—"}</div>
                </div>
              ))}
            </div>
            <div style={{ background: "#0A1A0A", border: "1px solid #00FF8820", borderRadius: 10, padding: 14, marginBottom: 10 }}>
              <span style={{ color: "#00FF88", fontSize: 11, fontWeight: 700 }}>💡 Key Insight: </span>
              <span style={{ color: "#AAA", fontSize: 13 }}>{research.summary?.keyInsight}</span>
            </div>
            <div style={{ background: "#1A0A00", border: "1px solid #FF6B3520", borderRadius: 10, padding: 14 }}>
              <span style={{ color: "#FF6B35", fontSize: 11, fontWeight: 700 }}>⚡ Do Now: </span>
              <span style={{ color: "#AAA", fontSize: 13 }}>{research.summary?.urgentAction}</span>
            </div>
          </div>

          {/* Filter + shortlist button */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", gap: 8 }}>
              {["All", "Safe", "Good", "Reach"].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  style={{ background: filter === f ? "#141414" : "transparent", border: `1px solid ${filter === f ? "#333" : "#1A1A1A"}`, color: filter === f ? "#E0E0E0" : "#444", padding: "6px 14px", borderRadius: 20, cursor: "pointer", fontSize: 12 }}>
                  {f} {f !== "All" && `(${research.colleges?.filter(c => c.chance === f).length || 0})`}
                </button>
              ))}
            </div>
            {shortlist.length > 0 && (
              <button onClick={() => setStep("shortlist")}
                style={{ background: "#00FFB215", border: "1px solid #00FFB240", color: "#00FFB2", padding: "8px 18px", borderRadius: 20, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
                View Shortlist ({shortlist.length}) →
              </button>
            )}
          </div>

          {/* College cards */}
          {filtered.map(c => (
            <CollegeCard key={c.id} college={c}
              selected={shortlist.some(x => x.id === c.id)}
              onSelect={toggleShortlist}
              onApply={setApplyTarget} />
          ))}
        </div>
      )}

      {/* ── SHORTLIST ── */}
      {step === "shortlist" && (
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "28px 20px", animation: "fadeUp 0.4s ease" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div>
              <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 24, fontWeight: 800 }}>Your Shortlist</div>
              <div style={{ color: "#444", fontSize: 13, marginTop: 4 }}>{shortlist.length} college{shortlist.length !== 1 ? "s" : ""} selected — click Apply Now on any to begin</div>
            </div>
            <button onClick={() => setStep("results")} style={{ background: "#0C0C0C", border: "1px solid #1E1E1E", color: "#666", padding: "8px 16px", borderRadius: 10, cursor: "pointer", fontSize: 13 }}>← Back to Results</button>
          </div>
          {shortlist.map(c => (
            <CollegeCard key={c.id} college={c} selected onSelect={toggleShortlist} onApply={setApplyTarget} />
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {applyTarget && <ApplyModal college={applyTarget} profile={profile} onClose={() => setApplyTarget(null)} />}
    </div>
  );
}
