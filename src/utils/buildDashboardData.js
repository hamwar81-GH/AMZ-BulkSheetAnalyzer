function formatCompactNumber(value) {
  const numericValue = Number(value) || 0;

  if (numericValue >= 1000000) {
    return `${(numericValue / 1000000).toFixed(1)}M`;
  }

  if (numericValue >= 1000) {
    return `${Math.round(numericValue / 1000)}K`;
  }

  return `${Math.round(numericValue)}`;
}

function toPercentString(value) {
  return `${Number(value || 0).toFixed(0)}%`;
}

function createChannelSummary(label, metrics) {
  return {
    label,
    spend: metrics.spend,
    sales: metrics.sales,
    orders: metrics.orders,
    acos: metrics.acos,
    cvr: metrics.cvr,
    clicks: metrics.clicks,
    impressions: formatCompactNumber(metrics.impressions),
  };
}

function createTableRows(type, metrics) {
  return [
    {
      type,
      impressions: metrics.impressions,
      clicks: metrics.clicks,
      ctr: toPercentString(metrics.ctr),
      cpc: metrics.cpc,
      spend: metrics.spend,
      spendPct: "100%",
      sales: metrics.sales,
      salesPct: "100%",
      orders: metrics.orders,
      acos: metrics.acos,
      cvr: metrics.cvr,
      total: true,
    },
  ];
}

function createTarget(metric, current, target, currentColor, targetColor, accent, note) {
  return { metric, current, target, currentColor, targetColor, accent, note };
}

export function buildDashboardData(metrics) {
  const spMetrics = metrics?.SP ?? {};
  const sbMetrics = metrics?.SB ?? {};
  const sdMetrics = metrics?.SD ?? {};
  const totalMetrics = metrics?.total ?? {};

  return {
    period: "Uploaded Bulk Sheet",
    hero: {
      impressions: totalMetrics.impressions || 0,
      clicks: totalMetrics.clicks || 0,
      spend: totalMetrics.spend || 0,
      sales: totalMetrics.sales || 0,
      orders: totalMetrics.orders || 0,
      units: totalMetrics.units || 0,
      ctr: totalMetrics.ctr || 0,
      cvr: totalMetrics.cvr || 0,
      cpc: totalMetrics.cpc || 0,
      roas: totalMetrics.roas || 0,
      acos: totalMetrics.acos || 0,
    },
    summary: [
      createChannelSummary("Sponsored Products", spMetrics),
      createChannelSummary("Sponsored Brands", sbMetrics),
      createChannelSummary("Sponsored Display", sdMetrics),
      {
        ...createChannelSummary("GRAND TOTAL", totalMetrics),
        grand: true,
      },
    ],
    spFeb: createTableRows("SP Total", spMetrics),
    spMar: createTableRows("SP Total", spMetrics),
    sbFeb: createTableRows("SB Total", sbMetrics),
    sbMar: createTableRows("SB Total", sbMetrics),
    combined: createTableRows("All Campaigns", totalMetrics),
    targets: [
      createTarget("Total ACOS", `${totalMetrics.acos || 0}%`, "Improve", "#EF4444", "#22C55E", "#0D9488", "Based on uploaded bulk sheet totals"),
      createTarget("SP ROAS", `${spMetrics.roas || 0}x`, "Increase", "#F59E0B", "#22C55E", "#F97316", "Sponsored Products efficiency"),
      createTarget("SB ROAS", `${sbMetrics.roas || 0}x`, "Increase", "#F59E0B", "#22C55E", "#7C3AED", "Sponsored Brands efficiency"),
      createTarget("SD ROAS", `${sdMetrics.roas || 0}x`, "Increase", "#F59E0B", "#22C55E", "#22C55E", "Sponsored Display efficiency"),
      createTarget("Total Orders", `${totalMetrics.orders || 0}`, "Grow", "#F59E0B", "#22C55E", "#F59E0B", "Conversion volume from uploaded data"),
      createTarget("Total Clicks", `${totalMetrics.clicks || 0}`, "Grow", "#F59E0B", "#22C55E", "#EF4444", "Traffic generated across all channels"),
    ],
    takeaways: [
      `Sponsored Products spend: $${Number(spMetrics.spend || 0).toLocaleString("en-US")}, sales: $${Number(spMetrics.sales || 0).toLocaleString("en-US")}, ACOS: ${spMetrics.acos || 0}%.`,
      `Sponsored Brands spend: $${Number(sbMetrics.spend || 0).toLocaleString("en-US")}, sales: $${Number(sbMetrics.sales || 0).toLocaleString("en-US")}, ACOS: ${sbMetrics.acos || 0}%.`,
      `Sponsored Display spend: $${Number(sdMetrics.spend || 0).toLocaleString("en-US")}, sales: $${Number(sdMetrics.sales || 0).toLocaleString("en-US")}, ACOS: ${sdMetrics.acos || 0}%.`,
      `Total ROAS from uploaded data is ${totalMetrics.roas || 0}x across ${Number(totalMetrics.orders || 0).toLocaleString("en-US")} orders.`,
      `Combined reach from the uploaded file is ${formatCompactNumber(totalMetrics.impressions || 0)} impressions and ${Number(totalMetrics.clicks || 0).toLocaleString("en-US")} clicks.`,
    ],
  };
}
