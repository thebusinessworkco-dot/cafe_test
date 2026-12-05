import { google } from "googleapis";
import {
  getGoogleServiceAccountEmail,
  getGoogleServiceAccountPrivateKey,
  getGoogleSheetsSpreadsheetId,
} from "../src/lib/env";
import { SHEETS_HEADERS, SHEETS_TABS } from "../src/lib/sheets-schema";

async function main() {
  const spreadsheetId = getGoogleSheetsSpreadsheetId();
  const clientEmail = getGoogleServiceAccountEmail();
  const privateKey = getGoogleServiceAccountPrivateKey();

  if (!spreadsheetId || !clientEmail || !privateKey) {
    console.error(
      "Missing Google Sheets env vars. Please configure GOOGLE_SHEETS_SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY in .env.local"
    );
    process.exit(1);
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const sheets = google.sheets({ version: "v4", auth });
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existingTitles = new Set(
    (meta.data.sheets ?? []).map((s) => s.properties?.title).filter(Boolean)
  );

  const missingTabs = Object.values(SHEETS_TABS).filter(
    (title) => !existingTitles.has(title)
  );

  if (missingTabs.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: missingTabs.map((title) => ({
          addSheet: { properties: { title } },
        })),
      },
    });
    console.log(`Created missing tabs: ${missingTabs.join(", ")}`);
  } else {
    console.log("All 7 required tabs already exist.");
  }

  // Ensure headers exist in row 1 of each tab
  for (const title of Object.values(SHEETS_TABS)) {
    const headers = SHEETS_HEADERS[title];
    const existing = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${title}'!A1:Z1`,
    });

    const firstRow = existing.data.values?.[0] ?? [];
    if (firstRow.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${title}'!A1`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [headers] },
      });
      console.log(`Initialized headers for "${title}"`);
    }
  }

  console.log("Google Sheets setup complete.");
}

main().catch((err) => {
  console.error("Google Sheets setup failed:", err);
  process.exit(1);
});
