function toNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const normalized = value.replace(/[$,%\s,]/g, "");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function formatRatio(value) {
  return `${Number(value || 0).toFixed(2)}x`;
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(0)}%`;
}

function getRowsByChannel(normalizedData) {
  return ["SP", "SB", "SD"].flatMap((channel) =>
    Array.isArray(normalizedData?.[channel])
      ? normalizedData[channel].flatMap((sheet) =>
          Array.isArray(sheet?.rows)
            ? sheet.rows.map((row) => ({ ...row, channel }))
            : []
        )
      : []
  );
}

function aggregateCampaigns(normalizedData) {
  const rows = getRowsByChannel(normalizedData);
  const campaigns = new Map();

  rows.forEach((row) => {
    const campaignName = String(row?.campaign || "").trim() || "Unnamed Campaign";
    const existing = campaigns.get(campaignName) || {
      campaign: campaignName,
      channel: row.channel,
      spend: 0,
      sales: 0,
      clicks: 0,
      impressions: 0,
      orders: 0,
    };

    existing.spend += toNumber(row?.spend);
    existing.sales += toNumber(row?.sales);
    existing.clicks += toNumber(row?.clicks);
    existing.impressions += toNumber(row?.impressions);
    existing.orders += toNumber(row?.orders);

    campaigns.set(campaignName, existing);
  });

  return Array.from(campaigns.values()).map((campaign) => ({
    ...campaign,
    roas: campaign.spend > 0 ? campaign.sales / campaign.spend : 0,
    acos: campaign.sales > 0 ? (campaign.spend / campaign.sales) * 100 : 0,
  }));
}

function ListCard({ title, items, renderValue }) {
  return (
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
          fontSize: 14,
          fontWeight: 700,
          color: "#0F1C2E",
          marginBottom: 12,
          fontFamily: "Syne, sans-serif",
        }}
      >
        {title}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.length === 0 ? (
          <div style={{ fontSize: 13, color: "#475569" }}>No data available</div>
        ) : (
          items.map((item, index) => (
            <div
              key={`${item.campaign}-${index}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                borderBottom: index === items.length - 1 ? "none" : "1px solid #E2E8F0",
                paddingBottom: index === items.length - 1 ? 0 : 10,
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#0F1C2E" }}>
                  {item.campaign}
                </div>
                <div style={{ fontSize: 12, color: "#475569" }}>{item.channel}</div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#0D9488", whiteSpace: "nowrap" }}>
                {renderValue(item)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function InsightsPanel({ normalizedData }) {
  const campaigns = aggregateCampaigns(normalizedData);

  const topSales = [...campaigns].sort((a, b) => b.sales - a.sales).slice(0, 5);
  const topRoas = [...campaigns]
    .filter((campaign) => campaign.spend > 0)
    .sort((a, b) => b.roas - a.roas)
    .slice(0, 5);
  const highAcos = [...campaigns]
    .filter((campaign) => campaign.sales > 0 && campaign.acos > 40)
    .sort((a, b) => b.acos - a.acos)
    .slice(0, 5);
  const zeroSalesSpend = [...campaigns]
    .filter((campaign) => campaign.spend > 0 && campaign.sales === 0)
    .sort((a, b) => b.spend - a.spend)
    .slice(0, 5);

  return (
    <section
      style={{
        maxWidth: 1200,
        margin: "0 auto",
        padding: "0 24px 44px",
      }}
    >
      <div
        style={{
          fontFamily: "Syne, sans-serif",
          fontSize: 24,
          fontWeight: 800,
          color: "#0F1C2E",
          marginBottom: 16,
        }}
      >
        Campaign Insights
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 14,
        }}
      >
        <ListCard
          title="Top 5 by Sales"
          items={topSales}
          renderValue={(item) => formatCurrency(item.sales)}
        />
        <ListCard
          title="Top 5 by ROAS"
          items={topRoas}
          renderValue={(item) => formatRatio(item.roas)}
        />
        <ListCard
          title="High ACOS (>40%)"
          items={highAcos}
          renderValue={(item) => formatPercent(item.acos)}
        />
        <ListCard
          title="Zero Sales Spend"
          items={zeroSalesSpend}
          renderValue={(item) => formatCurrency(item.spend)}
        />
      </div>
    </section>
  );
}
