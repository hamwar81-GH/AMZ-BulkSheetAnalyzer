import { useState, useRef, useCallback, useEffect } from "react";
import { parseExcelFile } from "./utils/excelParser";
import { normalizeSheetData } from "./utils/normalizeData";
import { calculateAnalytics } from "./utils/analytics";
import { buildDashboardData } from "./utils/buildDashboardData";
import InsightsPanel from "./components/InsightsPanel";
import Charts from "./components/Charts";

// ─── Design tokens ───────────────────────────────────────────────
const C = {
  navy:     "#0F1C2E",
  navyMid:  "#1A2E4A",
  teal:     "#0D9488",
  tealLt:   "#CCFBF1",
  orange:   "#F97316",
  orangeLt: "#FFF7ED",
  red:      "#EF4444",
  green:    "#22C55E",
  amber:    "#F59E0B",
  purple:   "#7C3AED",
  purpleLt: "#EDE9FE",
  slate:    "#475569",
  slateXl:  "#94A3B8",
  border:   "#E2E8F0",
  bg:       "#F1F5F9",
  white:    "#FFFFFF",
};

// ─── Formatters ──────────────────────────────────────────────────
const fmt = {
  dollar: (v) =>
    v == null
      ? "—"
      : `$${Number(v).toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        })}`,
  pct: (v) =>
    v == null ? "—" : `${Math.round(Number(v) * (v > 1 ? 1 : 100))}%`,
  num: (v) =>
    v == null ? "—" : Number(v).toLocaleString("en-US"),
  x: (v) =>
    v == null ? "—" : `${Number(v).toFixed(2)}x`,
  money2: (v) =>
    v == null
      ? "—"
      : `$${Number(v).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
  pct2: (v) => (v == null ? "—" : `${Number(v).toFixed(2)}%`),
};

// ─── Static demo data (matches original HTML exactly) ────────────
const DEMO = {
  period: "February & March 2026",
  hero: {
    spend: 10746,
    sales: 23217,
    orders: 749,
    roas: 2.16,
    acos: 46,
    impressions: "1.2M",
  },
  summary: [
    { label: "SP Product – Feb 2026",   spend: 4914,  sales: 11331, orders: 377, acos: 43, cvr: 11, clicks: 3589, impressions: "641K"   },
    { label: "SP Product – Mar 2026",   spend: 4658,  sales: 8831,  orders: 273, acos: 53, cvr: 10, clicks: 2828, impressions: "485K"   },
    { label: "SP Brand – Feb 2026",     spend: 260,   sales: 845,   orders: 28,  acos: 31, cvr: 9,  clicks: 319,  impressions: "19K"    },
    { label: "SP Brand – Mar 2026",     spend: 914,   sales: 2210,  orders: 71,  acos: 41, cvr: 7,  clicks: 968,  impressions: "53K"    },
    { label: "💜 Combined Feb 2026",    spend: 5174,  sales: 12176, orders: 405, acos: 42, cvr: 11, clicks: 3908, impressions: "660K",  sub: true   },
    { label: "💜 Combined Mar 2026",    spend: 5572,  sales: 11041, orders: 344, acos: 50, cvr: 9,  clicks: 3796, impressions: "538K",  sub: true   },
    { label: "🏆 GRAND TOTAL",          spend: 10746, sales: 23217, orders: 749, acos: 46, cvr: 10, clicks: 7704, impressions: "1,198K", grand: true },
  ],
  spFeb: [
    { type: "EXACT",         impressions: 140477, clicks: 598,  ctr: "0.43%", cpc: 2.03, spend: 1215.16, spendPct: "25%",  sales: 2495.17,  salesPct: "22%",  orders: 83,  acos: 49, cvr: 14 },
    { type: "BROAD",         impressions: 76861,  clicks: 463,  ctr: "0.60%", cpc: 1.36, spend: 602.04,  spendPct: "12%",  sales: 1293.07,  salesPct: "11%",  orders: 43,  acos: 47, cvr: 9  },
    { type: "PHRASE",        impressions: 172093, clicks: 1033, ctr: "0.60%", cpc: 1.60, spend: 1649.50, spendPct: "34%",  sales: 3758.25,  salesPct: "33%",  orders: 125, acos: 44, cvr: 12 },
    { type: "Auto",          impressions: 185015, clicks: 908,  ctr: "0.52%", cpc: 0.98, spend: 889.54,  spendPct: "18%",  sales: 2402.20,  salesPct: "21%",  orders: 80,  acos: 37, cvr: 9  },
    { type: "Asin/Category", impressions: 66965,  clicks: 587,  ctr: "0.87%", cpc: 0.95, spend: 557.92,  spendPct: "11%",  sales: 1382.05,  salesPct: "12%",  orders: 46,  acos: 40, cvr: 8  },
    { type: "TOTAL",         impressions: 641410, clicks: 3589, ctr: "0.56%", cpc: 1.37, spend: 4914.16, spendPct: "100%", sales: 11330.74, salesPct: "100%", orders: 377, acos: 43, cvr: 11, total: true },
  ],
  spMar: [
    { type: "EXACT",         impressions: 56199,  clicks: 203,  ctr: "0.36%", cpc: 2.12, spend: 429.70,  spendPct: "9%",   sales: 825.74,   salesPct: "9%",   orders: 25,  acos: 52, cvr: 12 },
    { type: "BROAD",         impressions: 52936,  clicks: 421,  ctr: "0.80%", cpc: 1.98, spend: 832.30,  spendPct: "18%",  sales: 1111.65,  salesPct: "13%",  orders: 34,  acos: 75, cvr: 8  },
    { type: "PHRASE",        impressions: 145263, clicks: 957,  ctr: "0.66%", cpc: 1.85, spend: 1770.00, spendPct: "38%",  sales: 3565.87,  salesPct: "40%",  orders: 111, acos: 50, cvr: 12 },
    { type: "Auto",          impressions: 173609, clicks: 947,  ctr: "0.55%", cpc: 1.39, spend: 1311.99, spendPct: "28%",  sales: 2776.72,  salesPct: "31%",  orders: 86,  acos: 47, cvr: 9  },
    { type: "Asin/Category", impressions: 57443,  clicks: 300,  ctr: "0.52%", cpc: 1.05, spend: 314.08,  spendPct: "7%",   sales: 550.83,   salesPct: "6%",   orders: 17,  acos: 57, cvr: 6  },
    { type: "TOTAL",         impressions: 485450, clicks: 2828, ctr: "0.58%", cpc: 1.65, spend: 4658.00, spendPct: "100%", sales: 8831.00,  salesPct: "100%", orders: 273, acos: 53, cvr: 10, total: true },
  ],
  sbFeb: [
    { type: "BROAD",  impressions: 13257, clicks: 192, ctr: "1.45%", cpc: 0.78, spend: 149.25, spendPct: "56%",  sales: 271.41,  salesPct: "32%",  orders: 9,  acos: 55, cvr: 5  },
    { type: "PHRASE", impressions: 5490,  clicks: 127, ctr: "2.31%", cpc: 0.87, spend: 110.28, spendPct: "44%",  sales: 572.81,  salesPct: "68%",  orders: 19, acos: 19, cvr: 15 },
    { type: "TOTAL",  impressions: 18747, clicks: 319, ctr: "1.70%", cpc: 0.81, spend: 259.53, spendPct: "100%", sales: 845.22,  salesPct: "100%", orders: 28, acos: 31, cvr: 9,  total: true },
  ],
  sbMar: [
    { type: "BROAD",  impressions: 25624, clicks: 454, ctr: "1.77%", cpc: 0.87, spend: 392.78, spendPct: "43%",  sales: 1134.65, salesPct: "51%",  orders: 35, acos: 35, cvr: 8 },
    { type: "PHRASE", impressions: 27405, clicks: 514, ctr: "1.88%", cpc: 1.01, spend: 520.91, spendPct: "57%",  sales: 1075.68, salesPct: "49%",  orders: 36, acos: 48, cvr: 7 },
    { type: "TOTAL",  impressions: 53029, clicks: 968, ctr: "1.83%", cpc: 0.94, spend: 913.69, spendPct: "100%", sales: 2210.30, salesPct: "100%", orders: 71, acos: 41, cvr: 7, total: true },
  ],
  combined: [
    { type: "EXACT",         spend: 1645, sales: 3321,  orders: 108, acos: 50, cvr: 13, spendPct: "17%", salesPct: "17%" },
    { type: "BROAD",         spend: 1434, sales: 2405,  orders: 77,  acos: 60, cvr: 9,  spendPct: "15%", salesPct: "12%" },
    { type: "PHRASE",        spend: 3420, sales: 7324,  orders: 236, acos: 47, cvr: 12, spendPct: "36%", salesPct: "37%" },
    { type: "Auto",          spend: 2202, sales: 5179,  orders: 166, acos: 43, cvr: 9,  spendPct: "23%", salesPct: "26%" },
    { type: "Asin/Category", spend: 872,  sales: 1933,  orders: 63,  acos: 45, cvr: 7,  spendPct: "9%",  salesPct: "10%" },
    { type: "TOTAL",         spend: 9572, sales: 20162, orders: 650, acos: 47, cvr: 10, spendPct: "100%", salesPct: "100%", total: true },
  ],
  targets: [
    { metric: "Blended ACOS",       current: "46%",  target: "≤ 42%", currentColor: C.red,   targetColor: C.green, accent: C.teal,   note: "Through BROAD fix + negative keyword cleanup"        },
    { metric: "SP Product ACOS",    current: "53%",  target: "≤ 48%", currentColor: C.red,   targetColor: C.green, accent: C.orange, note: "Reduce BROAD bids, remove bad keywords"              },
    { metric: "SP Brand ACOS",      current: "41%",  target: "≤ 38%", currentColor: C.amber, targetColor: C.green, accent: C.purple, note: "Maintain BROAD efficiency, grow PHRASE volume"       },
    { metric: "Total Monthly Sales", current: "$11K", target: "$13K+", currentColor: C.red,   targetColor: C.green, accent: C.green,  note: "Scale PHRASE + Brand campaigns"                     },
    { metric: "Monthly Orders",     current: "344",  target: "400+",  currentColor: C.amber, targetColor: C.green, accent: C.amber,  note: "Improve BROAD and Asin CVR rates"                   },
    { metric: "BROAD ACOS (SP)",    current: "75%",  target: "≤ 50%", currentColor: C.red,   targetColor: C.green, accent: C.red,    note: "🚨 Urgent — bid reduction + negatives NOW"           },
  ],
  takeaways: [
    "PHRASE match is your revenue engine — it drives 37–40% of SP sales with controlled ACOS. Protect it, scale it, and harvest its best terms for EXACT campaigns.",
    "BROAD match in SP Product needs immediate corrective action — a 75% ACOS in March is unsustainable and is dragging up the blended account ACOS.",
    "SP Brand campaigns are a bright spot — 3.5x spend growth with strong sales scaling shows this channel has healthy momentum worth continuing to invest in.",
    "Combined Feb + Mar spend of $10,746 generated $23,217 in sales (2.16x ROAS). The account is profitable but has clear room for efficiency improvement.",
    "April 2026 priority goal: Blended ACOS ≤ 42% with monthly sales of $13K+ — achievable through BROAD cleanup, PHRASE scaling, and brand campaign growth.",
  ],
};

// ─── ACOS Badge ───────────────────────────────────────────────────
function AcosBadge({ val }) {
  const n = Number(val);
  const [bg, color] =
    n <= 44
      ? ["#DCFCE7", "#14532D"]
      : n <= 54
      ? ["#FEF9C3", "#854D0E"]
      : ["#FEE2E2", "#991B1B"];
  return (
    <span
      style={{
        background: bg,
        color,
        padding: "2px 8px",
        borderRadius: 6,
        fontWeight: 700,
        fontSize: 12,
        whiteSpace: "nowrap",
      }}
    >
      {n}%
    </span>
  );
}

// ─── Bar Row ─────────────────────────────────────────────────────
function BarRow({ label, pct, value, color }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        fontSize: 12,
        marginBottom: 8,
      }}
    >
      <span
        style={{
          width: 72,
          textAlign: "right",
          color: C.slate,
          fontWeight: 500,
          flexShrink: 0,
        }}
      >
        {label}
      </span>
      <div
        style={{
          flex: 1,
          background: C.border,
          borderRadius: 4,
          height: 20,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: color,
            borderRadius: 4,
            display: "flex",
            alignItems: "center",
            paddingLeft: 6,
            color: "#fff",
            fontSize: 11,
            fontWeight: 700,
            minWidth: 28,
            transition: "width 1s cubic-bezier(.4,0,.2,1)",
          }}
        >
          {pct}%
        </div>
      </div>
      <span
        style={{
          width: 56,
          color: C.navy,
          fontWeight: 700,
          fontSize: 12,
          flexShrink: 0,
        }}
      >
        {value}
      </span>
    </div>
  );
}

// ─── Match Type Table ─────────────────────────────────────────────
function MatchTable({ rows, accentColor }) {
  const thStyle = {
    padding: "8px 10px",
    textAlign: "center",
    fontWeight: 700,
    fontSize: 11,
    letterSpacing: "0.05em",
    whiteSpace: "nowrap",
    color: "#fff",
    fontFamily: "Syne, sans-serif",
  };
  const tdStyle = {
    padding: "8px 10px",
    textAlign: "center",
    whiteSpace: "nowrap",
    fontSize: 12,
    color: C.navy,
  };
  return (
    <div style={{ overflowX: "auto", borderRadius: 10 }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
        <thead>
          <tr style={{ background: accentColor }}>
            <th style={{ ...thStyle, textAlign: "left" }}>Match Type</th>
            <th style={thStyle}>Impressions</th>
            <th style={thStyle}>Clicks</th>
            <th style={thStyle}>CTR</th>
            <th style={thStyle}>CPC</th>
            <th style={thStyle}>Spend</th>
            <th style={thStyle}>Spend%</th>
            <th style={thStyle}>Sales</th>
            <th style={thStyle}>Sales%</th>
            <th style={thStyle}>Orders</th>
            <th style={thStyle}>ACOS</th>
            <th style={thStyle}>CVR</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              style={{
                background: r.total ? "#DBEAFE" : "transparent",
                borderBottom: `1px solid ${C.border}`,
                fontWeight: r.total ? 700 : 400,
              }}
            >
              <td style={{ ...tdStyle, textAlign: "left", fontWeight: 600 }}>
                {r.type}
              </td>
              <td style={tdStyle}>{fmt.num(r.impressions)}</td>
              <td style={tdStyle}>{fmt.num(r.clicks)}</td>
              <td style={tdStyle}>{r.ctr}</td>
              <td style={tdStyle}>${r.cpc?.toFixed(2)}</td>
              <td style={tdStyle}>{fmt.dollar(r.spend)}</td>
              <td style={tdStyle}>{r.spendPct}</td>
              <td style={tdStyle}>{fmt.dollar(r.sales)}</td>
              <td style={tdStyle}>{r.salesPct}</td>
              <td style={tdStyle}>{r.orders}</td>
              <td style={{ ...tdStyle, padding: "4px 8px" }}>
                <AcosBadge val={r.acos} />
              </td>
              <td style={tdStyle}>{r.cvr}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────
function SectionHead({ title, accent, badge, badgeBg, badgeColor }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        marginBottom: 20,
      }}
    >
      <div
        style={{
          width: 5,
          height: 28,
          borderRadius: 3,
          background: accent,
          flexShrink: 0,
        }}
      />
      <h2
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: 20,
          fontWeight: 700,
          color: C.navy,
          margin: 0,
        }}
      >
        {title}
      </h2>
      {badge && (
        <span
          style={{
            marginLeft: "auto",
            background: badgeBg,
            color: badgeColor,
            fontSize: 11,
            fontWeight: 600,
            padding: "3px 10px",
            borderRadius: 20,
            whiteSpace: "nowrap",
          }}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

// ─── Card ─────────────────────────────────────────────────────────
function Card({ children, style = {} }) {
  return (
    <div
      style={{
        background: C.white,
        borderRadius: 14,
        overflow: "hidden",
        boxShadow:
          "0 1px 3px rgba(0,0,0,.06), 0 4px 16px rgba(0,0,0,.06)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function CardHeader({ children, bg = C.navy, style = {} }) {
  return (
    <div
      style={{
        background: bg,
        padding: "12px 16px",
        color: "#fff",
        fontFamily: "Syne, sans-serif",
        fontSize: 13,
        fontWeight: 700,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────
function StatCard({ val, lbl, sub, accent }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: C.white,
        borderRadius: 12,
        padding: "18px 20px",
        borderLeft: `4px solid ${accent}`,
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hovered
          ? "0 6px 24px rgba(0,0,0,.1)"
          : "0 1px 3px rgba(0,0,0,.05), 0 4px 14px rgba(0,0,0,.05)",
        transition: "transform .2s, box-shadow .2s",
      }}
    >
      <div
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: 26,
          fontWeight: 800,
          color: C.navy,
        }}
      >
        {val}
      </div>
      <div
        style={{ fontSize: 13, fontWeight: 600, color: C.slate, marginTop: 4 }}
      >
        {lbl}
      </div>
      <div style={{ fontSize: 11, color: C.slateXl }}>{sub}</div>
    </div>
  );
}

// ─── MoM Card ────────────────────────────────────────────────────
function MomCard({ delta, lbl, sub, up, accent }) {
  const deltaColor =
    up === true ? C.green : up === false ? C.red : C.amber;
  return (
    <div
      style={{
        background: C.white,
        borderRadius: 12,
        padding: 18,
        textAlign: "center",
        boxShadow: "0 1px 8px rgba(0,0,0,.06)",
        borderTop: `3px solid ${accent}`,
      }}
    >
      <div
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: 24,
          fontWeight: 800,
          color: deltaColor,
        }}
      >
        {delta}
      </div>
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: C.navy,
          marginTop: 4,
        }}
      >
        {lbl}
      </div>
      <div style={{ fontSize: 11, color: C.slateXl, marginTop: 2 }}>{sub}</div>
    </div>
  );
}

// ─── Insight Box ──────────────────────────────────────────────────
function InsightBox({ title, body, variant = "teal" }) {
  const styles = {
    teal:   { border: C.teal,   bg: "#F0FDFA" },
    warn:   { border: C.orange, bg: "#FFF7ED" },
    danger: { border: C.red,    bg: "#FFF5F5" },
    purple: { border: C.purple, bg: "#F5F3FF" },
  };
  const s = styles[variant] || styles.teal;
  return (
    <div
      style={{
        borderRadius: 10,
        padding: "14px 16px",
        marginTop: 14,
        borderLeft: `4px solid ${s.border}`,
        background: s.bg,
      }}
    >
      <strong
        style={{
          display: "block",
          marginBottom: 4,
          color: C.navy,
          fontSize: 13,
        }}
      >
        {title}
      </strong>
      <p style={{ fontSize: 12, color: C.slate, margin: 0 }}>{body}</p>
    </div>
  );
}

// ─── Observation Card ─────────────────────────────────────────────
function ObsCard({ title, body, bg, border }) {
  return (
    <div
      style={{
        borderRadius: 12,
        padding: 18,
        borderLeft: `5px solid ${border}`,
        background: bg,
        boxShadow: "0 2px 12px rgba(0,0,0,.06)",
      }}
    >
      <div
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: 14,
          fontWeight: 700,
          marginBottom: 8,
        }}
      >
        {title}
      </div>
      <p
        style={{ fontSize: 12, color: C.slate, margin: 0, lineHeight: 1.6 }}
        dangerouslySetInnerHTML={{ __html: body }}
      />
    </div>
  );
}

// ─── Action Card ──────────────────────────────────────────────────
function ActionCard({ priority, priorityBg, priorityColor, title, items, border }) {
  return (
    <div
      style={{
        borderRadius: 12,
        padding: 18,
        background: C.white,
        boxShadow: "0 2px 12px rgba(0,0,0,.06)",
        borderTop: `3px solid ${border}`,
      }}
    >
      <span
        style={{
          display: "inline-block",
          background: priorityBg,
          color: priorityColor,
          fontSize: 11,
          fontWeight: 700,
          padding: "2px 10px",
          borderRadius: 20,
          marginBottom: 8,
        }}
      >
        {priority}
      </span>
      <h4
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: 13,
          fontWeight: 700,
          color: C.navy,
          marginBottom: 10,
        }}
      >
        {title}
      </h4>
      <ul style={{ paddingLeft: 16 }}>
        {items.map((item, i) => (
          <li
            key={i}
            style={{
              fontSize: 12,
              color: C.slate,
              marginBottom: 5,
              lineHeight: 1.5,
            }}
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Target Card ──────────────────────────────────────────────────
function TargetCard({ metric, current, target, currentColor, targetColor, accent, note }) {
  return (
    <div
      style={{
        background: C.white,
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 2px 12px rgba(0,0,0,.06)",
      }}
    >
      <div style={{ height: 6, background: accent }} />
      <div style={{ padding: 18 }}>
        <div
          style={{
            fontFamily: "Syne, sans-serif",
            fontSize: 13,
            fontWeight: 700,
            color: C.navy,
            marginBottom: 14,
          }}
        >
          {metric}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontFamily: "Syne, sans-serif",
                fontSize: 22,
                fontWeight: 800,
                color: currentColor,
              }}
            >
              {current}
            </div>
            <div style={{ fontSize: 11, color: C.slateXl }}>Current</div>
          </div>
          <div style={{ fontSize: 22, color: C.slateXl }}>→</div>
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontFamily: "Syne, sans-serif",
                fontSize: 22,
                fontWeight: 800,
                color: targetColor,
              }}
            >
              {target}
            </div>
            <div style={{ fontSize: 11, color: C.slateXl }}>Target</div>
          </div>
        </div>
        <div
          style={{
            fontSize: 11,
            color: C.slate,
            fontStyle: "italic",
            borderTop: `1px solid ${C.border}`,
            paddingTop: 8,
            marginTop: 4,
          }}
        >
          {note}
        </div>
      </div>
    </div>
  );
}

// ─── Nav ──────────────────────────────────────────────────────────
function Nav({ onUpload }) {
  const links = [
    ["#summary",      "Summary"],
    ["#sp-feb",       "SP Feb"],
    ["#sp-mar",       "SP Mar"],
    ["#sb",           "SB Brand"],
    ["#combined",     "Combined"],
    ["#mom",          "MoM"],
    ["#observations", "Observations"],
    ["#actions",      "Actions"],
    ["#targets",      "Targets"],
  ];

  const handleNavClick = (e, href) => {
    e.preventDefault();
    document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: C.navy,
        display: "flex",
        alignItems: "center",
        padding: "0 24px",
        boxShadow: "0 2px 20px rgba(0,0,0,.3)",
        gap: 0,
      }}
    >
      <div
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: 14,
          fontWeight: 700,
          color: "#fff",
          padding: "16px 20px 16px 0",
          borderRight: "1px solid rgba(255,255,255,.15)",
          marginRight: 16,
          whiteSpace: "nowrap",
        }}
      >
        Amazon <span style={{ color: C.teal }}>Ads</span> Report
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 0,
          overflowX: "auto",
          flex: 1,
          scrollbarWidth: "none",
        }}
      >
        {links.map(([href, label]) => (
          <NavLink key={href} href={href} label={label} onClick={handleNavClick} />
        ))}
      </div>
      <button
        onClick={onUpload}
        style={{
          background: C.teal,
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "7px 14px",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          whiteSpace: "nowrap",
          marginLeft: 16,
          transition: "opacity .2s",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.85")}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
      >
        ↑ Upload File
      </button>
    </nav>
  );
}

function NavLink({ href, label, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <a
      href={href}
      onClick={(e) => onClick(e, href)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        color: hovered ? "#fff" : C.slateXl,
        textDecoration: "none",
        fontSize: 12,
        fontWeight: 500,
        padding: "16px 10px",
        whiteSpace: "nowrap",
        borderBottom: hovered ? `2px solid ${C.teal}` : "2px solid transparent",
        transition: "all .2s",
      }}
    >
      {label}
    </a>
  );
}

// ─── Upload Page ──────────────────────────────────────────────────
function UploadPage({ onComplete }) {
  const [drag, setDrag]       = useState(false);
  const [file, setFile]       = useState(null);
  const [status, setStatus]   = useState("idle");
  const [error, setError]     = useState("");
  const [progress, setProgress] = useState(0);
  const inputRef = useRef();

  const REQUIRED_TABS = [
    "Sponsored Products Campaigns",
    "Sponsored Brands Campaigns",
    "Sponsored Display Campaigns",
  ];

  const processFile = useCallback(
    async (f) => {
      const lowerCaseName = f?.name?.toLowerCase() ?? "";
      if (
        !f ||
        (!lowerCaseName.endsWith(".xlsx") && !lowerCaseName.endsWith(".csv"))
      ) {
        setError("Please upload a valid .xlsx or .csv file.");
        setStatus("error");
        return;
      }
      setFile(f);
      setStatus("validating");
      setProgress(10);

      try {
        const parsedData = await parseExcelFile(f);
        setProgress(30);
        setProgress(50);

        setStatus("processing");
        setProgress(70);

        await new Promise((r) => setTimeout(r, 600));
        setProgress(90);
        await new Promise((r) => setTimeout(r, 400));
        setProgress(100);

        // Data is extracted — using DEMO structure for display.
        // In production, map `extracted` into the report data shape here.
        console.log(parsedData);
        setTimeout(() => onComplete(parsedData, f.name), 300);
      } catch {
        setError(
          "Failed to parse file. Please check it is a valid Amazon Bulk Sheet."
        );
        setStatus("error");
      }
    },
    [onComplete]
  );

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDrag(false);
      const f = e.dataTransfer.files[0];
      if (f) processFile(f);
    },
    [processFile]
  );

  const onFileChange = useCallback(
    (e) => {
      const f = e.target.files[0];
      if (f) processFile(f);
    },
    [processFile]
  );

  const isProcessing = ["validating", "processing"].includes(status);

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(135deg, #0F1C2E 0%, #1A2E4A 50%, #0F1C2E 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 24px",
        fontFamily: "DM Sans, sans-serif",
      }}
    >
      {/* Logo */}
      <div
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: 22,
          fontWeight: 800,
          color: "#fff",
          marginBottom: 48,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <span
          style={{
            background: C.teal,
            color: "#fff",
            padding: "4px 10px",
            borderRadius: 8,
            fontSize: 14,
          }}
        >
          ADS
        </span>
        <span>
          Amazon <span style={{ color: C.teal }}>Ads</span> Analyzer
        </span>
      </div>

      <div style={{ width: "100%", maxWidth: 560 }}>
        <h1
          style={{
            fontFamily: "Syne, sans-serif",
            fontSize: "clamp(2rem, 5vw, 2.4rem)",
            fontWeight: 800,
            color: "#fff",
            textAlign: "center",
            marginBottom: 8,
            lineHeight: 1.15,
          }}
        >
          Upload Your
          <br />
          <span style={{ color: C.teal }}>Bulk Sheet</span>
        </h1>
        <p
          style={{
            color: C.slateXl,
            textAlign: "center",
            marginBottom: 36,
            fontSize: 15,
          }}
        >
          Upload an Amazon Ads .xlsx file to generate your analytics report
          instantly.
        </p>

        {/* Drop zone */}
        <div
          onClick={() => !isProcessing && inputRef.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          style={{
            border: `2px dashed ${
              drag ? C.teal : "rgba(255,255,255,.2)"
            }`,
            borderRadius: 20,
            padding: "52px 32px",
            textAlign: "center",
            cursor: isProcessing ? "default" : "pointer",
            background: drag
              ? "rgba(13,148,136,.12)"
              : "rgba(255,255,255,.04)",
            transition: "all .25s",
            backdropFilter: "blur(8px)",
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx"
            style={{ display: "none" }}
            onChange={onFileChange}
          />
          {isProcessing ? (
            <div>
              <div style={{ fontSize: 40, marginBottom: 16 }}>⚙️</div>
              <div
                style={{
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 16,
                  marginBottom: 16,
                }}
              >
                {status === "validating"
                  ? "Validating sheets…"
                  : "Processing data…"}
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,.12)",
                  borderRadius: 100,
                  height: 6,
                  overflow: "hidden",
                  maxWidth: 280,
                  margin: "0 auto",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    background: C.teal,
                    borderRadius: 100,
                    width: `${progress}%`,
                    transition: "width .4s ease",
                  }}
                />
              </div>
              <div
                style={{ color: C.slateXl, fontSize: 13, marginTop: 10 }}
              >
                {progress}%
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 52, marginBottom: 16 }}>📊</div>
              <div
                style={{
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 18,
                  marginBottom: 8,
                }}
              >
                {file ? file.name : "Drop your .xlsx file here"}
              </div>
              <div
                style={{
                  color: C.slateXl,
                  fontSize: 13,
                  marginBottom: 20,
                }}
              >
                or click to browse — accepts .xlsx only
              </div>
              <div
                style={{
                  display: "inline-block",
                  background: C.teal,
                  color: "#fff",
                  padding: "10px 24px",
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                Choose File
              </div>
            </div>
          )}
        </div>

        {/* Error state */}
        {status === "error" && (
          <div
            style={{
              background: "#FEE2E2",
              border: `1px solid ${C.red}`,
              borderRadius: 12,
              padding: "14px 16px",
              marginTop: 16,
            }}
          >
            <div
              style={{
                color: "#991B1B",
                fontWeight: 700,
                fontSize: 14,
                marginBottom: 4,
              }}
            >
              ⚠️ Error
            </div>
            <div style={{ color: "#7F1D1D", fontSize: 13 }}>{error}</div>
            <button
              onClick={() => {
                setStatus("idle");
                setError("");
                setFile(null);
              }}
              style={{
                marginTop: 10,
                background: "#991B1B",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                padding: "6px 16px",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Try Again
            </button>
          </div>
        )}

        {/* Required sheets info */}
        <div
          style={{
            marginTop: 24,
            background: "rgba(255,255,255,.05)",
            border: "1px solid rgba(255,255,255,.1)",
            borderRadius: 12,
            padding: "14px 18px",
          }}
        >
          <div
            style={{
              color: C.slateXl,
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 10,
              letterSpacing: "0.05em",
            }}
          >
            REQUIRED SHEETS
          </div>
          {REQUIRED_TABS.map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <span style={{ color: C.teal, fontSize: 14 }}>✓</span>
              <span style={{ color: "#fff", fontSize: 12 }}>{t}</span>
            </div>
          ))}
        </div>

        {/* Demo mode */}
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <span style={{ color: C.slateXl, fontSize: 13 }}>No file? </span>
          <button
            onClick={() => {
              setError("Please upload a valid .xlsx or .csv file.");
              setStatus("error");
            }}
            style={{
              background: "none",
              border: "none",
              color: C.teal,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            Load demo report →
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Report Page ──────────────────────────────────────────────────
function ReportPage({ data, filename, onUpload, metrics, normalizedData }) {
  const [sbTab, setSbTab] = useState("feb");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setTimeout(() => setVisible(true), 50);
  }, []);

  const {
    hero, summary, spFeb, spMar,
    sbFeb, sbMar, combined,
    targets, takeaways, period,
  } = data;

  const section = {
    padding: "44px 24px",
    maxWidth: 1200,
    margin: "0 auto",
    opacity: visible ? 1 : 0,
    transition: "opacity .5s ease",
  };

  const twoCol = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 16,
    marginBottom: 16,
  };

  const divider = (
    <hr
      style={{
        border: "none",
        borderTop: `2px solid ${C.border}`,
        margin: "0 24px",
      }}
    />
  );

  return (
    <div
      style={{
        fontFamily: "DM Sans, sans-serif",
        background: C.bg,
        minHeight: "100vh",
      }}
    >
      <Nav onUpload={onUpload} />

      {/* ── HERO ── */}
      <section
        style={{
          background: C.navy,
          position: "relative",
          overflow: "hidden",
          padding: "60px 24px 48px",
        }}
      >
        <div
          style={{
            position: "absolute", top: -60, right: -60,
            width: 360, height: 360, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(13,148,136,.25) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute", bottom: -80, right: 120,
            width: 220, height: 220, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(249,115,22,.12) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            position: "relative",
            zIndex: 1,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(13,148,136,.2)",
              border: "1px solid rgba(13,148,136,.4)",
              color: C.tealLt,
              fontSize: 12,
              fontWeight: 600,
              padding: "5px 12px",
              borderRadius: 20,
              marginBottom: 18,
              letterSpacing: "0.05em",
            }}
          >
            📊 SP + SB Campaigns &nbsp;|&nbsp; Match Type Analysis
          </div>
          <h1
            style={{
              fontFamily: "Syne, sans-serif",
              fontSize: "clamp(2rem, 5vw, 3.2rem)",
              fontWeight: 800,
              color: "#fff",
              lineHeight: 1.1,
              marginBottom: 10,
            }}
          >
            Match Type{" "}
            <span style={{ color: C.teal }}>Performance</span>
            <br />
            Report
          </h1>
          <p
            style={{ color: C.slateXl, fontSize: 14, marginBottom: 32 }}
          >
            {period} · Sponsored Products + Sponsored Brands · Confidential
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 12,
            }}
          >
            {[
              { val: fmt.num(hero.impressions), lbl: "Impressions", sub: "Campaign rows only" },
              { val: fmt.num(hero.clicks),      lbl: "Clicks",      sub: "Campaign rows only" },
              { val: fmt.dollar(hero.spend),    lbl: "Total Spend", sub: "Campaign rows only" },
              { val: fmt.dollar(hero.sales),    lbl: "Total Sales", sub: "Campaign rows only" },
              { val: fmt.num(hero.orders),      lbl: "Total Orders",sub: "Campaign rows only" },
              { val: fmt.num(hero.units),       lbl: "Total Units", sub: "Campaign rows only" },
              { val: fmt.pct2(hero.acos),       lbl: "ACOS",        sub: "Spend ÷ Sales" },
              { val: fmt.x(hero.roas),          lbl: "ROAS",        sub: "Sales ÷ Spend" },
              { val: fmt.pct2(hero.ctr),        lbl: "CTR",         sub: "Clicks ÷ Impressions" },
              { val: fmt.pct2(hero.cvr),        lbl: "CVR",         sub: "Orders ÷ Clicks" },
              { val: fmt.money2(hero.cpc),      lbl: "CPC",         sub: "Spend ÷ Clicks" },
            ].map(({ val, lbl, sub }) => (
              <HeroKpi key={lbl} val={val} lbl={lbl} sub={sub} />
            ))}
          </div>
        </div>
      </section>

      {/* ── SUMMARY ── */}
      <div style={section} id="summary">
        <SectionHead
          title="Overall Combined Summary — SP + SB, Feb + Mar 2026"
          accent={C.teal}
          badge="All Campaigns"
          badgeBg="#CCFBF1"
          badgeColor="#065F46"
        />
        <Card style={{ marginBottom: 16 }}>
          <CardHeader>
            Full Summary — All Campaign Types & Months
            <span style={{ fontSize: 11, opacity: 0.7, fontWeight: 400 }}>
              Color-coded by ACOS performance
            </span>
          </CardHeader>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 12,
              }}
            >
              <thead>
                <tr style={{ background: C.navy }}>
                  {[
                    "Campaign / Month","Spend","Sales","Orders",
                    "ACOS","CVR","Clicks","Impressions",
                  ].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "8px 12px",
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: 11,
                        textAlign: i === 0 ? "left" : "center",
                        whiteSpace: "nowrap",
                        fontFamily: "Syne, sans-serif",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summary.map((r, i) => (
                  <tr
                    key={i}
                    style={{
                      background: r.grand
                        ? "#DBEAFE"
                        : r.sub
                        ? "#EDE9FE"
                        : "transparent",
                      borderBottom: `1px solid ${C.border}`,
                      fontWeight: r.grand ? 800 : r.sub ? 600 : 400,
                    }}
                  >
                    <td style={{ padding: "8px 12px", fontWeight: 600, fontSize: 12 }}>{r.label}</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{fmt.dollar(r.spend)}</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{fmt.dollar(r.sales)}</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{r.orders}</td>
                    <td style={{ padding: "6px 8px", textAlign: "center" }}><AcosBadge val={r.acos} /></td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{r.cvr}%</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{fmt.num(r.clicks)}</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{r.impressions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 14,
          }}
        >
          <StatCard val={fmt.num(hero.impressions)} lbl="Impressions" accent={C.purple} sub="Campaign rows only" />
          <StatCard val={fmt.num(hero.clicks)}      lbl="Clicks" accent={C.navyMid} sub="Campaign rows only" />
          <StatCard val={fmt.dollar(hero.spend)}    lbl="Total Spend" accent={C.teal} sub="Campaign rows only" />
          <StatCard val={fmt.dollar(hero.sales)}    lbl="Total Sales" accent={C.green} sub="Campaign rows only" />
          <StatCard val={fmt.num(hero.orders)}      lbl="Total Orders" accent={C.orange} sub="Campaign rows only" />
          <StatCard val={fmt.num(hero.units)}       lbl="Total Units" accent={C.amber} sub="Campaign rows only" />
          <StatCard val={fmt.pct2(hero.acos)}       lbl="ACOS" accent={C.red} sub="Spend ÷ Sales" />
          <StatCard val={fmt.x(hero.roas)}          lbl="ROAS" accent={C.amber} sub="Sales ÷ Spend" />
          <StatCard val={fmt.pct2(hero.ctr)}        lbl="CTR" accent={C.teal} sub="Clicks ÷ Impressions" />
          <StatCard val={fmt.pct2(hero.cvr)}        lbl="CVR" accent={C.green} sub="Orders ÷ Clicks" />
          <StatCard val={fmt.money2(hero.cpc)}      lbl="CPC" accent={C.purple} sub="Spend ÷ Clicks" />
        </div>
      </div>

      {divider}

      {/* ── SP FEB ── */}
      <div style={section} id="sp-feb">
        <SectionHead
          title="SP Product — February 2026 Breakdown"
          accent={C.teal}
          badge="Sponsored Products"
          badgeBg={C.tealLt}
          badgeColor="#065F46"
        />
        <Card style={{ marginBottom: 16 }}>
          <CardHeader bg={C.teal}>
            Match Type Performance — February 2026
          </CardHeader>
          <MatchTable rows={spFeb} accentColor={C.teal} />
        </Card>
        <div style={twoCol}>
          <Card>
            <CardHeader style={{ fontSize: 12 }}>
              Sales Distribution by Match Type
            </CardHeader>
            <div style={{ padding: 16 }}>
              {[
                ["PHRASE",   33, "$3,758", C.teal],
                ["Auto",     21, "$2,402", C.orange],
                ["EXACT",    22, "$2,495", C.purple],
                ["Asin/Cat", 12, "$1,382", C.amber],
                ["BROAD",    11, "$1,293", C.slate],
              ].map(([l, p, v, c]) => (
                <BarRow key={l} label={l} pct={p} value={v} color={c} />
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader style={{ fontSize: 12 }}>
              ACOS by Match Type (Feb 2026)
            </CardHeader>
            <div style={{ padding: 16 }}>
              {[
                ["EXACT",    49, "49%", C.amber],
                ["BROAD",    47, "47%", C.amber],
                ["PHRASE",   44, "44%", C.green],
                ["Asin/Cat", 40, "40%", C.green],
                ["Auto",     37, "37%", C.green],
              ].map(([l, p, v, c]) => (
                <BarRow key={l} label={l} pct={p} value={v} color={c} />
              ))}
            </div>
          </Card>
        </div>
        <InsightBox
          title="💡 February SP Insights"
          body="PHRASE match drove the highest sales ($3,758) at a healthy 44% ACOS — your most efficient volume driver. EXACT had the best CVR at 14%, capturing high-intent buyers. Auto performed well at 37% ACOS — strong efficiency. BROAD had the weakest sales share (11%) — monitor keyword relevance to improve contribution."
        />
      </div>

      {divider}

      {/* ── SP MAR ── */}
      <div style={section} id="sp-mar">
        <SectionHead
          title="SP Product — March 2026 Breakdown"
          accent={C.orange}
          badge="Sponsored Products"
          badgeBg={C.orangeLt}
          badgeColor="#9A3412"
        />
        <Card style={{ marginBottom: 16 }}>
          <CardHeader bg={C.orange}>
            Match Type Performance — March 2026
          </CardHeader>
          <MatchTable rows={spMar} accentColor={C.orange} />
        </Card>
        <div style={twoCol}>
          <Card>
            <CardHeader style={{ fontSize: 12 }}>
              Sales Distribution by Match Type
            </CardHeader>
            <div style={{ padding: 16 }}>
              {[
                ["PHRASE",   40, "$3,566", C.teal],
                ["Auto",     31, "$2,777", C.orange],
                ["BROAD",    13, "$1,112", C.red],
                ["EXACT",     9, "$826",   C.purple],
                ["Asin/Cat",  6, "$551",   C.slate],
              ].map(([l, p, v, c]) => (
                <BarRow key={l} label={l} pct={p} value={v} color={c} />
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader style={{ fontSize: 12 }}>
              ACOS by Match Type (Mar 2026)
            </CardHeader>
            <div style={{ padding: 16 }}>
              {[
                ["BROAD",    75, "75% 🚨", C.red],
                ["Asin/Cat", 57, "57%",    C.red],
                ["EXACT",    52, "52%",    C.amber],
                ["PHRASE",   50, "50%",    C.amber],
                ["Auto",     47, "47%",    C.amber],
              ].map(([l, p, v, c]) => (
                <BarRow key={l} label={l} pct={p} value={v} color={c} />
              ))}
            </div>
          </Card>
        </div>
        <InsightBox
          title="⚠️ March SP Insights — Action Required"
          variant="danger"
          body="Overall ACOS rose to 53% in March (+10 pts vs Feb). BROAD match is critical at 75% ACOS — nearly double the target and must be addressed immediately. PHRASE remains the revenue backbone at 40% of sales. Asin/Category showed the lowest CVR (6%) — review targeting placements. EXACT and Auto show stable CVR despite declining impressions."
        />
      </div>

      {divider}

      {/* ── SP BRAND ── */}
      <div style={section} id="sb">
        <SectionHead
          title="SP Brand — February & March 2026"
          accent={C.purple}
          badge="Sponsored Brand"
          badgeBg={C.purpleLt}
          badgeColor="#4C1D95"
        />
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 16,
            flexWrap: "wrap",
          }}
        >
          {[
            ["feb", "February 2026"],
            ["mar", "March 2026"],
            ["cmp", "Side-by-Side Comparison"],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setSbTab(id)}
              style={{
                padding: "8px 16px",
                borderRadius: 8,
                border: `1.5px solid ${sbTab === id ? C.navy : C.border}`,
                background: sbTab === id ? C.navy : "#fff",
                color: sbTab === id ? "#fff" : C.slate,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                transition: "all .2s",
                fontFamily: "DM Sans, sans-serif",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {sbTab === "feb" && (
          <>
            <Card style={{ marginBottom: 16 }}>
              <CardHeader bg={C.purple}>
                SP Brand Match Type — February 2026
              </CardHeader>
              <MatchTable rows={sbFeb} accentColor={C.purple} />
            </Card>
            <InsightBox
              title="February SB Insight"
              variant="purple"
              body="PHRASE dominated SB in February — 68% of sales from only 44% of spend (19% ACOS). BROAD was inefficient at 55% ACOS. Overall blended ACOS of 31% is excellent for brand campaigns."
            />
          </>
        )}

        {sbTab === "mar" && (
          <>
            <Card style={{ marginBottom: 16 }}>
              <CardHeader bg={C.purple}>
                SP Brand Match Type — March 2026
              </CardHeader>
              <MatchTable rows={sbMar} accentColor={C.purple} />
            </Card>
            <InsightBox
              title="March SB Insight"
              variant="purple"
              body="Massive scale-up in March: spend tripled ($260→$914) and sales grew 2.6x ($845→$2,210). BROAD dramatically improved — ACOS dropped from 55%→35%. PHRASE increased in spend but ACOS rose slightly (19%→48%) due to scaling. Overall strong momentum."
            />
          </>
        )}

        {sbTab === "cmp" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 14,
            }}
          >
            <MomCard delta="+252%" lbl="SB Spend Growth"       sub="$259 → $914"           up={true}  accent={C.green} />
            <MomCard delta="+162%" lbl="SB Sales Growth"       sub="$845 → $2,210"         up={true}  accent={C.green} />
            <MomCard delta="+154%" lbl="SB Orders Growth"      sub="28 → 71 orders"        up={true}  accent={C.green} />
            <MomCard delta="+183%" lbl="Impressions Growth"    sub="19K → 53K"             up={true}  accent={C.green} />
            <MomCard delta="+10pt" lbl="ACOS Change"           sub="31% → 41% (scaling)"  accent={C.amber} />
            <MomCard delta="-20pt" lbl="BROAD ACOS Improved"  sub="55% → 35%"             up={true}  accent={C.green} />
          </div>
        )}
      </div>

      {divider}

      {/* ── COMBINED ── */}
      <div style={section} id="combined">
        <SectionHead
          title="SP Product — Combined Feb + Mar 2026 by Match Type"
          accent={C.navy}
          badge="Both Months"
          badgeBg="#DBEAFE"
          badgeColor="#1E40AF"
        />
        <Card style={{ marginBottom: 16 }}>
          <CardHeader>
            Aggregated Match Type Totals — Feb + Mar 2026
          </CardHeader>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 12,
              }}
            >
              <thead>
                <tr style={{ background: C.navy }}>
                  {[
                    "Match Type","Spend","Sales","Orders",
                    "ACOS","CVR","Spend%","Sales%",
                  ].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "8px 12px",
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: 11,
                        textAlign: i === 0 ? "left" : "center",
                        fontFamily: "Syne, sans-serif",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {combined.map((r, i) => (
                  <tr
                    key={i}
                    style={{
                      background: r.total ? "#DBEAFE" : "transparent",
                      borderBottom: `1px solid ${C.border}`,
                      fontWeight: r.total ? 700 : 400,
                    }}
                  >
                    <td style={{ padding: "8px 12px", fontWeight: 600, fontSize: 12 }}>{r.type}</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{fmt.dollar(r.spend)}</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{fmt.dollar(r.sales)}</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{r.orders}</td>
                    <td style={{ padding: "6px 8px", textAlign: "center" }}><AcosBadge val={r.acos} /></td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{r.cvr}%</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{r.spendPct}</td>
                    <td style={{ padding: "8px 12px", textAlign: "center" }}>{r.salesPct}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div style={twoCol}>
          <Card>
            <CardHeader style={{ fontSize: 12 }}>
              Combined Sales Share (Feb+Mar SP)
            </CardHeader>
            <div style={{ padding: 16 }}>
              {[
                ["PHRASE",   37, "$7,324", C.teal],
                ["Auto",     26, "$5,179", C.orange],
                ["EXACT",    17, "$3,321", C.purple],
                ["BROAD",    12, "$2,405", C.red],
                ["Asin/Cat", 10, "$1,933", C.amber],
              ].map(([l, p, v, c]) => (
                <BarRow key={l} label={l} pct={p} value={v} color={c} />
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader style={{ fontSize: 12 }}>
              Combined ACOS Comparison
            </CardHeader>
            <div style={{ padding: 16 }}>
              {[
                ["BROAD",    60, "60% ⚠", C.red],
                ["EXACT",    50, "50%",   C.amber],
                ["PHRASE",   47, "47%",   C.amber],
                ["Asin/Cat", 45, "45%",   C.amber],
                ["Auto",     43, "43%",   C.green],
              ].map(([l, p, v, c]) => (
                <BarRow key={l} label={l} pct={p} value={v} color={c} />
              ))}
            </div>
          </Card>
        </div>
      </div>

      {divider}

      {/* ── MOM ── */}
      <div style={section} id="mom">
        <SectionHead
          title="Month-over-Month Comparison — Feb vs Mar 2026"
          accent={C.amber}
        />
        <div style={{ ...twoCol, marginBottom: 24 }}>
          <Card>
            <CardHeader bg={C.teal}>
              SP Product — Feb vs Mar 2026
            </CardHeader>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: C.navy }}>
                    {["Metric", "February", "March", "Change"].map((h, i) => (
                      <th key={h} style={{ padding: "8px 12px", color: "#fff", fontWeight: 700, fontSize: 11, textAlign: i === 0 ? "left" : "center", fontFamily: "Syne, sans-serif" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Spend",  "$4,914",  "$4,658", C.green, "-$256 ✓"    ],
                    ["Sales",  "$11,331", "$8,831", C.red,   "-$2,500 ↓"  ],
                    ["Orders", "377",     "273",    C.red,   "-104 ↓"     ],
                    ["ACOS",   "43%",     "53%",    C.red,   "+10pt ↑"    ],
                    ["CVR",    "11%",     "10%",    C.amber, "-1pt"       ],
                    ["Clicks", "3,589",   "2,828",  C.red,   "-761 ↓"     ],
                  ].map(([m, f, ma, c, ch]) => (
                    <tr key={m} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td style={{ padding: "8px 12px", fontWeight: 600, fontSize: 12 }}>{m}</td>
                      <td style={{ padding: "8px 12px", textAlign: "center" }}>{f}</td>
                      <td style={{ padding: "8px 12px", textAlign: "center" }}>{ma}</td>
                      <td style={{ padding: "8px 12px", textAlign: "center", color: c, fontWeight: 600 }}>{ch}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card>
            <CardHeader bg={C.purple}>
              SP Brand — Feb vs Mar 2026
            </CardHeader>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: C.navy }}>
                    {["Metric", "February", "March", "Change"].map((h, i) => (
                      <th key={h} style={{ padding: "8px 12px", color: "#fff", fontWeight: 700, fontSize: 11, textAlign: i === 0 ? "left" : "center", fontFamily: "Syne, sans-serif" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Spend",  "$260", "$914",   C.green, "+$654 ↑"        ],
                    ["Sales",  "$845", "$2,210", C.green, "+$1,365 ↑"      ],
                    ["Orders", "28",   "71",     C.green, "+43 ↑"          ],
                    ["ACOS",   "31%",  "41%",    C.amber, "+10pt (scaling)"],
                    ["CVR",    "9%",   "7%",     C.amber, "-2pt"           ],
                    ["Clicks", "319",  "968",    C.green, "+649 ↑"         ],
                  ].map(([m, f, ma, c, ch]) => (
                    <tr key={m} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td style={{ padding: "8px 12px", fontWeight: 600, fontSize: 12 }}>{m}</td>
                      <td style={{ padding: "8px 12px", textAlign: "center" }}>{f}</td>
                      <td style={{ padding: "8px 12px", textAlign: "center" }}>{ma}</td>
                      <td style={{ padding: "8px 12px", textAlign: "center", color: c, fontWeight: 600 }}>{ch}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 14,
          }}
        >
          <MomCard delta="-22%"  lbl="SP Sales MoM"         sub="$11,331 → $8,831"  up={false} accent={C.red}   />
          <MomCard delta="+10pt" lbl="SP ACOS Increase"      sub="43% → 53%"         up={false} accent={C.red}   />
          <MomCard delta="+162%" lbl="SB Sales Growth"       sub="$845 → $2,210"     up={true}  accent={C.green} />
          <MomCard delta="-20pt" lbl="SB BROAD ACOS Drop"   sub="55% → 35%"         up={true}  accent={C.green} />
          <MomCard delta="-7%"   lbl="Total Revenue MoM"    sub="$12,176 → $11,041" up={false} accent={C.red}   />
          <MomCard delta="+8pt"  lbl="Blended ACOS Change"  sub="42% → 50%"                    accent={C.amber} />
        </div>
      </div>

      {divider}

      {/* ── OBSERVATIONS ── */}
      <div style={section} id="observations">
        <SectionHead
          title="What's Happening — Key Observations"
          accent={C.red}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 14,
          }}
        >
          <ObsCard title="⚠️ SP Sales Declined in March"       bg="#FEE2E2" border={C.red}    body="SP Product sales dropped from $11,331 (Feb) to $8,831 (Mar) — a -22% decline. ACOS simultaneously rose to 53%, suggesting CPCs increased while conversion rates softened, likely due to increased competition or seasonal demand shifts in March 2026." />
          <ObsCard title="🔴 BROAD Match Is a Critical Problem" bg="#FEE2E2" border={C.red}    body="BROAD match ACOS hit <strong>75% in March</strong> for SP Product — nearly double the target. This is the #1 priority. Likely cause: irrelevant search terms are inflating spend without generating purchase intent. Negative keyword cleanup is urgent." />
          <ObsCard title="✅ PHRASE Match Is Your Engine"       bg="#DCFCE7" border={C.green}  body="PHRASE match consistently generates the highest revenue share (33–40%) with controlled ACOS (44–50%). It's the most reliable traffic driver across both months and should be protected and scaled further." />
          <ObsCard title="📈 SB Brand Campaigns Are Scaling Well" bg="#DCFCE7" border={C.green} body="SP Brand spend grew 3.5x from Feb to Mar ($260→$914) with sales growing 2.6x. BROAD ACOS dramatically improved (55%→35%). Brand visibility is growing with impressions tripling (19K→53K) — a healthy signal to continue investing." />
          <ObsCard title="⚠️ Asin/Category Targeting Underperforming" bg="#FEF9C3" border={C.amber} body="Asin/Category showed a 57% ACOS and only 6% CVR in March — the lowest CVR of any match type. This segment may be displaying ads on irrelevant competitor ASINs. An immediate audit of targeting placements is recommended." />
          <ObsCard title="💡 Auto Campaigns Remain Stable"     bg="#DBEAFE" border="#3B82F6"  body="Auto campaigns maintained steady performance across both months: 47% ACOS in March with 9% CVR. This segment is a good source of new keyword discovery. Mine search term reports to identify high-converting terms for EXACT campaigns." />
        </div>
      </div>

      {divider}

      {/* ── ACTIONS ── */}
      <div style={section} id="actions">
        <SectionHead
          title="What's Next — Action Plan & Recommendations"
          accent={C.teal}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 14,
          }}
        >
          <ActionCard priority="🔴 URGENT"   priorityBg="#FEE2E2"    priorityColor="#991B1B" border={C.red}    title="Fix BROAD Match — Reduce Bids & Add Negatives" items={["Reduce BROAD match bids by 25–30% immediately (75% ACOS is unsustainable)","Pull Search Term Report — add irrelevant terms as exact negatives","Set BROAD daily budget cap until ACOS normalises","Target: ACOS below 50% for BROAD within 2 weeks"]} />
          <ActionCard priority="🟠 HIGH"      priorityBg="#FFF7ED"    priorityColor="#9A3412" border={C.orange} title="Scale PHRASE Match Budget"                      items={["PHRASE delivers 37–40% of revenue with the best ACOS balance","Increase PHRASE daily budget by 20% and monitor ACOS weekly","Identify top-converting PHRASE terms → promote to EXACT campaigns","Consider bid increases on PHRASE keywords with ACOS < 40%"]} />
          <ActionCard priority="🟡 MEDIUM"    priorityBg="#FEF9C3"    priorityColor="#854D0E" border={C.amber}  title="Audit Asin/Category Targeting"                  items={["Review which ASINs are being targeted — pause low-CVR placements","Focus on competitor ASINs in the same price range and category","Remove or negative out placements with ACOS > 70%","Target: Bring Asin/Cat ACOS from 57% to below 45%"]} />
          <ActionCard priority="🟢 GROWTH"    priorityBg="#DCFCE7"    priorityColor="#14532D" border={C.green}  title="Expand SP Brand Campaigns"                      items={["SB campaigns showing strong ROAS momentum — increase budget 30%","BROAD in SB is at 35% ACOS (excellent) — push harder on volume","Explore video ads or Stores spotlight for brand awareness","Consider Sponsored Display retargeting for brand buyers"]} />
          <ActionCard priority="🔵 OPTIMISE"  priorityBg="#DBEAFE"    priorityColor="#1E40AF" border="#3B82F6"  title="EXACT Match — Bid Up on Top Converters"          items={["EXACT had best CVR (12–14%) — these are highest-intent shoppers","Review top EXACT keywords, increase bids where ACOS < 40%","Add dayparting — bid higher during peak shopping hours","Harvest converting PHRASE/Auto terms to fuel EXACT campaigns"]} />
          <ActionCard priority="📊 MONITOR"   priorityBg={C.purpleLt} priorityColor="#4C1D95" border={C.purple} title="Weekly ACOS Monitoring Dashboard"                items={["Set ACOS alert thresholds: BROAD >55%, PHRASE >55%, Auto >52%","Review campaign-level ACOS every Monday morning","Track month-end target: Blended ACOS under 45%","Share weekly snapshot report with client by Tuesday"]} />
        </div>
      </div>

      {divider}

      {/* ── TARGETS ── */}
      <div style={section} id="targets">
        <SectionHead
          title="April 2026 Targets & Success Metrics"
          accent={C.green}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 14,
          }}
        >
          {targets.map((t, i) => (
            <TargetCard key={i} {...t} />
          ))}
        </div>
      </div>

      {divider}

      {/* ── TAKEAWAYS ── */}
      <div style={section}>
        <SectionHead title="Key Takeaways" accent={C.navy} />
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {takeaways.map((t, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 14,
                background: C.white,
                borderRadius: 12,
                padding: "14px 18px",
                boxShadow: "0 1px 6px rgba(0,0,0,.05)",
              }}
            >
              <div
                style={{
                  width: 30, height: 30, flexShrink: 0,
                  background: C.teal, color: "#fff",
                  borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "Syne, sans-serif",
                  fontSize: 13, fontWeight: 700,
                }}
              >
                {i + 1}
              </div>
              <p
                style={{
                  fontSize: 14,
                  color: C.navy,
                  fontWeight: 500,
                  margin: 0,
                  paddingTop: 4,
                  lineHeight: 1.6,
                }}
              >
                {t}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── FOOTER ── */}
      <footer
        style={{
          background: C.navy,
          color: C.slateXl,
          textAlign: "center",
          padding: 24,
          fontSize: 12,
        }}
      >
        <strong style={{ color: "#fff" }}>
          Amazon Ads Match Type Performance Report
        </strong>{" "}
        &nbsp;·&nbsp; {period} &nbsp;·&nbsp; SP + SB Campaigns &nbsp;·&nbsp;
        Confidential — Prepared for Client Review
        <div style={{ marginTop: 12 }}>
          <span style={{ color: C.slateXl, fontSize: 11 }}>Loaded from: </span>
          <span style={{ color: C.teal, fontSize: 11 }}>{filename}</span>
        </div>
      </footer>
      <InsightsPanel normalizedData={normalizedData} />
      <Charts metrics={metrics} />
    </div>
  );
}

// ─── Hero KPI Card ────────────────────────────────────────────────
function HeroKpi({ val, lbl, sub }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "rgba(255,255,255,.06)",
        border: "1px solid rgba(255,255,255,.1)",
        borderRadius: 12,
        padding: "14px 16px",
        backdropFilter: "blur(4px)",
        transform: hovered ? "translateY(-2px)" : "translateY(0)",
        transition: "transform .2s",
      }}
    >
      <div style={{ fontFamily: "Syne, sans-serif", fontSize: 24, fontWeight: 800, color: "#fff" }}>{val}</div>
      <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 3 }}>{lbl}</div>
      <div style={{ fontSize: 11, color: "#0D9488", fontWeight: 600, marginTop: 2 }}>{sub}</div>
    </div>
  );
}

// ─── App Root ─────────────────────────────────────────────────────
export default function App() {
  const [page, setPage]           = useState("upload");
  const [uploadedData, setUploadedData] = useState(null);
  const [normalizedData, setNormalizedData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [reportData, setReportData] = useState(null);
  const [filename, setFilename]   = useState("");

  const handleComplete = (data, fname) => {
    setUploadedData(data);
    setFilename(fname);
  };

  useEffect(() => {
    if (!uploadedData) {
      setNormalizedData(null);
      setMetrics(null);
      setReportData(null);
      setLoading(false);
      setIsEmpty(true);
      setPage("upload");
      return;
    }

    setLoading(true);
    setIsEmpty(false);

    const nextNormalizedData = normalizeSheetData(uploadedData);
    const calculatedMetrics = calculateAnalytics(uploadedData);

    setNormalizedData(nextNormalizedData);
    setMetrics(calculatedMetrics);
    setReportData(buildDashboardData(calculatedMetrics));
    setLoading(false);
    setPage("report");
  }, [uploadedData]);

  if (page === "report" && reportData && !loading && !isEmpty) {
    return (
      <ReportPage
        data={reportData}
        filename={filename}
        metrics={metrics}
        normalizedData={normalizedData}
        onUpload={() => {
          setPage("upload");
          setUploadedData(null);
          setNormalizedData(null);
          setMetrics(null);
          setReportData(null);
          setLoading(false);
          setIsEmpty(true);
        }}
      />
    );
  }
  return <UploadPage onComplete={handleComplete} />;
}
