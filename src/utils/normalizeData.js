const STANDARD_COLUMN_MAP = {
  campaign: ["Campaign", "Campaign Name"],
  impressions: ["Impressions"],
  clicks: ["Clicks"],
  spend: ["Spend"],
  sales: ["7 Day Total Sales", "Sales"],
  orders: ["7 Day Total Orders (#)", "Orders"],
};

function getFirstMatchingValue(row, candidates) {
  for (const columnName of candidates) {
    if (Object.prototype.hasOwnProperty.call(row, columnName)) {
      return row[columnName];
    }
  }

  return "";
}

function normalizeRow(row) {
  return {
    campaign: getFirstMatchingValue(row, STANDARD_COLUMN_MAP.campaign),
    impressions: getFirstMatchingValue(row, STANDARD_COLUMN_MAP.impressions),
    clicks: getFirstMatchingValue(row, STANDARD_COLUMN_MAP.clicks),
    spend: getFirstMatchingValue(row, STANDARD_COLUMN_MAP.spend),
    sales: getFirstMatchingValue(row, STANDARD_COLUMN_MAP.sales),
    orders: getFirstMatchingValue(row, STANDARD_COLUMN_MAP.orders),
  };
}

function normalizeRows(rows) {
  if (!Array.isArray(rows)) return [];

  return rows.map((row) => normalizeRow(row ?? {}));
}

export function normalizeSheetData(sheetData) {
  if (!sheetData || typeof sheetData !== "object") {
    return {
      SP: [],
      SB: [],
      SD: [],
    };
  }

  return {
    SP: Array.isArray(sheetData.SP)
      ? sheetData.SP.map((sheet) => ({
          ...sheet,
          rows: normalizeRows(sheet?.rows),
        }))
      : [],
    SB: Array.isArray(sheetData.SB)
      ? sheetData.SB.map((sheet) => ({
          ...sheet,
          rows: normalizeRows(sheet?.rows),
        }))
      : [],
    SD: Array.isArray(sheetData.SD)
      ? sheetData.SD.map((sheet) => ({
          ...sheet,
          rows: normalizeRows(sheet?.rows),
        }))
      : [],
  };
}

