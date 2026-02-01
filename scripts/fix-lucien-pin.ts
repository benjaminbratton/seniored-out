import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../.env.local') });

async function fixLucienPin() {
  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();

  const sheet = doc.sheetsByTitle['Players'];
  const rows = await sheet!.getRows();

  const lucien = rows.find(r => r.get('Name') === 'Lucien Bratton');
  if (lucien) {
    // Set PIN with leading apostrophe to force text format
    lucien.set('PIN', "'0408");
    await lucien.save();
    console.log('Fixed Lucien PIN to 0408');

    // Verify
    const rows2 = await sheet!.getRows();
    const lucien2 = rows2.find(r => r.get('Name') === 'Lucien Bratton');
    console.log('Verified PIN:', lucien2?.get('PIN'));
  }
}

fixLucienPin().catch(console.error);
