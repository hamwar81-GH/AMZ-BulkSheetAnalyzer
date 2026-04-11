function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function getMaxValue(metrics) {
  const values = [
    metrics?.SP?.spend || 0,
    metrics?.SP?.sales || 0,
    metrics?.SB?.spend || 0,
    metrics?.SB?.sales || 0,
    metrics?.SD?.spend || 0,
    metrics?.SD?.sales || 0,
  ];

  return Math.max(...values, 1);
}

function ChartRow({ label, spend, sales, maxValue }) {
  const spendWidth = `${Math.max((Number(spend || 0) / maxValue) * 100, 0)}%`;
  const salesWidth = `${Math.max((Number(sales || 0) / maxValue) * 100, 0)}%`;

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, color: "#0F1C2E" }}>{label}</div>
        <div style={{ fontSize: 12, color: "#475569" }}>
          Spend {formatCurrency(spend)} | Sales {formatCurrency(sales)}
        </div>
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        <div
          style={{
            height: 14,
            background: "#E2E8F0",
            borderRadius: 999,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: spendWidth,
              height: "100%",
              background: "#F97316",
              borderRadius: 999,
            }}
          />
        </div>
        <div
          style={{
            height: 14,
            background: "#E2E8F0",
            borderRadius: 999,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: salesWidth,
              height: "100%",
              background: "#0D9488",
              borderRadius: 999,
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default function Charts({ metrics }) {
  const maxValue = getMaxValue(metrics);

  return (
    <section
      style={{
        maxWidth: 1200,
        margin: "0 auto",
        padding: "0 24px 48px",
      }}
    >
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 12,
          padding: 16,
          boxShadow: "0 1px 6px rgba(0,0,0,.05)",
        }}
      >
        <div
          style={{
            fontFamily: "Syne, sans-serif",
            fontSize: 20,
            fontWeight: 800,
            color: "#0F1C2E",
            marginBottom: 8,
          }}
        >
          Spend vs Sales
        </div>
        <div style={{ fontSize: 12, color: "#475569", marginBottom: 16 }}>
          Orange represents spend and teal represents sales.
        </div>
        <div style={{ display: "grid", gap: 16 }}>
          <ChartRow
            label="Sponsored Products"
            spend={metrics?.SP?.spend}
            sales={metrics?.SP?.sales}
            maxValue={maxValue}
          />
          <ChartRow
            label="Sponsored Brands"
            spend={metrics?.SB?.spend}
            sales={metrics?.SB?.sales}
            maxValue={maxValue}
          />
          <ChartRow
            label="Sponsored Display"
            spend={metrics?.SD?.spend}
            sales={metrics?.SD?.sales}
            maxValue={maxValue}
          />
        </div>
      </div>
    </section>
  );
}
