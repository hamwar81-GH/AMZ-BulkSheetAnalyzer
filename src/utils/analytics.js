function toNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const normalizedValue = value.replace(/[$,%\s,]/g, "");
    const parsedValue = Number(normalizedValue);
    return Number.isFinite(parsedValue) ? parsedValue : 0;
  }

  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : 0;
}

function round(value, decimals = 2) {
  if (!Number.isFinite(value)) return 0;

  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function divideSafe(numerator, denominator) {
  if (!denominator) return 0;
  return numerator / denominator;
}

function getChannelRows(channelData) {
  if (!Array.isArray(channelData)) return [];

  return channelData.flatMap((sheet) =>
    Array.isArray(sheet?.rows) ? sheet.rows : []
  );
}

function calculateMetricsFromRows(rows) {
  const totals = rows.reduce(
    (accumulator, row) => {
      accumulator.spend += toNumber(row?.spend);
      accumulator.sales += toNumber(row?.sales);
      accumulator.clicks += toNumber(row?.clicks);
      accumulator.impressions += toNumber(row?.impressions);
      accumulator.orders += toNumber(row?.orders);
      return accumulator;
    },
    {
      spend: 0,
      sales: 0,
      clicks: 0,
      impressions: 0,
      orders: 0,
    }
  );

  return {
    spend: round(totals.spend),
    sales: round(totals.sales),
    clicks: round(totals.clicks, 0),
    impressions: round(totals.impressions, 0),
    orders: round(totals.orders, 0),
    acos: round(divideSafe(totals.spend, totals.sales) * 100),
    roas: round(divideSafe(totals.sales, totals.spend)),
    ctr: round(divideSafe(totals.clicks, totals.impressions) * 100),
    cpc: round(divideSafe(totals.spend, totals.clicks)),
    cvr: round(divideSafe(totals.orders, totals.clicks) * 100),
  };
}

export function calculateAnalytics(data) {
  const spMetrics = calculateMetricsFromRows(getChannelRows(data?.SP));
  const sbMetrics = calculateMetricsFromRows(getChannelRows(data?.SB));
  const sdMetrics = calculateMetricsFromRows(getChannelRows(data?.SD));

  const totalRows = [
    ...getChannelRows(data?.SP),
    ...getChannelRows(data?.SB),
    ...getChannelRows(data?.SD),
  ];

  return {
    SP: spMetrics,
    SB: sbMetrics,
    SD: sdMetrics,
    total: calculateMetricsFromRows(totalRows),
  };
}

