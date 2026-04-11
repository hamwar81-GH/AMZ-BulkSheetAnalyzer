import * as XLSX from "xlsx";

const EMPTY_PARSED_DATA = {
  SP: [],
  SB: [],
  SD: [],
};

function getSheetBucket(sheetName) {
  const normalizedName = String(sheetName).toUpperCase();

  if (normalizedName.includes("SP")) return "SP";
  if (normalizedName.includes("SB")) return "SB";
  if (normalizedName.includes("SD")) return "SD";

  return null;
}

function getFileBucket(fileName) {
  const normalizedName = String(fileName).toUpperCase();

  if (normalizedName.includes("SP")) return "SP";
  if (normalizedName.includes("SB")) return "SB";
  if (normalizedName.includes("SD")) return "SD";

  return null;
}

export async function parseExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {
    type: "array",
    raw: false,
  });

  const parsedData = {
    SP: [],
    SB: [],
    SD: [],
  };

  workbook.SheetNames.forEach((sheetName) => {
    const bucket = getSheetBucket(sheetName);
    if (!bucket) return;

    parsedData[bucket].push({
      sheetName,
      rows: XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
        defval: "",
      }),
    });
  });

  if (
    workbook.SheetNames.length === 1 &&
    parsedData.SP.length === 0 &&
    parsedData.SB.length === 0 &&
    parsedData.SD.length === 0
  ) {
    const fallbackBucket = getFileBucket(file.name);

    if (fallbackBucket) {
      const [sheetName] = workbook.SheetNames;

      parsedData[fallbackBucket].push({
        sheetName,
        rows: XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
          defval: "",
        }),
      });
    }
  }

  return parsedData;
}

export { EMPTY_PARSED_DATA };
