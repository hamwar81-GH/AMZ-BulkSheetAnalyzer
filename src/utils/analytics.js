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

const COLUMN_CANDIDATES = {
  entity: ["Entity"],
  impressions: ["Impressions"],
  clicks: ["Clicks"],
  spend: ["Spend"],
  sales: ["7 Day Total Sales", "Sales"],
  orders: ["7 Day Total Orders (#)", "Orders"],
  units: ["Units", "Total Units", "7 Day Total Units (#)", "Units Sold"],
};

function getRowValue(row, candidates) {
  if (!row || typeof row !== "object") return "";

  for (const candidate of candidates) {
    if (Object.prototype.hasOwnProperty.call(row, candidate)) {
      return row[candidate];
    }
  }

  const normalizedCandidates = candidates.map((candidate) =>
    String(candidate).trim().toLowerCase()
  );

  for (const [key, value] of Object.entries(row)) {
    if (normalizedCandidates.includes(String(key).trim().toLowerCase())) {
      return value;
    }
  }

  return "";
}

function getChannelRows(channelData) {
  if (!Array.isArray(channelData)) return [];

  return channelData.flatMap((sheet) =>
    Array.isArray(sheet?.rows) ? sheet.rows : []
  );
}

export function filterCampaignRows(data) {
  return getChannelRows(data).filter((row) => {
    const entity = getRowValue(row, COLUMN_CANDIDATES.entity);
    return String(entity).trim() === "Campaign";
  });
}

function calculateMetricsFromRows(rows) {
  const totals = rows.reduce(
    (accumulator, row) => {
      accumulator.impressions += toNumber(
        getRowValue(row, COLUMN_CANDIDATES.impressions)
      );
      accumulator.clicks += toNumber(getRowValue(row, COLUMN_CANDIDATES.clicks));
      accumulator.spend += toNumber(getRowValue(row, COLUMN_CANDIDATES.spend));
      accumulator.sales += toNumber(getRowValue(row, COLUMN_CANDIDATES.sales));
      accumulator.orders += toNumber(getRowValue(row, COLUMN_CANDIDATES.orders));
      accumulator.units += toNumber(getRowValue(row, COLUMN_CANDIDATES.units));
      return accumulator;
    },
    {
      impressions: 0,
      clicks: 0,
      spend: 0,
      sales: 0,
      orders: 0,
      units: 0,
    }
  );

  return {
    impressions: round(totals.impressions, 0),
    clicks: round(totals.clicks, 0),
    spend: round(totals.spend),
    sales: round(totals.sales),
    orders: round(totals.orders, 0),
    units: round(totals.units, 0),
    acos: round(divideSafe(totals.spend, totals.sales) * 100),
    roas: round(divideSafe(totals.sales, totals.spend)),
    ctr: round(divideSafe(totals.clicks, totals.impressions) * 100),
    cvr: round(divideSafe(totals.orders, totals.clicks) * 100),
    cpc: round(divideSafe(totals.spend, totals.clicks)),
  };
}

export function calculateAnalytics(data) {
  const spRows = filterCampaignRows(data?.SP);
  const sbRows = filterCampaignRows(data?.SB);
  const sdRows = filterCampaignRows(data?.SD);
  const totalRows = [...spRows, ...sbRows, ...sdRows];

  return {
    SP: calculateMetricsFromRows(spRows),
    SB: calculateMetricsFromRows(sbRows),
    SD: calculateMetricsFromRows(sdRows),
    total: calculateMetricsFromRows(totalRows),
  };
}
