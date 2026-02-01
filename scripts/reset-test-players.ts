import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../.env.local') });

async function resetTestPlayers() {
  console.log('Connecting to Google Sheets...');

  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();

  const sheet = doc.sheetsByTitle['Players'];
  const rows = await sheet!.getRows();

  // Reset Lucien
  const lucien = rows.find(r => r.get('Name') === 'Lucien Bratton');
  if (lucien) {
    lucien.set('Status', 'ALIVE');
    lucien.set('Target_ID', '1001');
    lucien.set('Target_Name', 'Isabella Robinson');
    lucien.set('Proof_Image', '');
    lucien.set('Tagged_By_ID', '');
    await lucien.save();
    console.log('✓ Reset Lucien Bratton to ALIVE, targeting Isabella Robinson');
  }

  // Reset Isabella
  const isabella = rows.find(r => r.get('Name') === 'Isabella Robinson');
  if (isabella) {
    isabella.set('Status', 'ALIVE');
    isabella.set('Tagged_By_ID', '');
    isabella.set('Proof_Image', '');
    await isabella.save();
    console.log('✓ Reset Isabella Robinson to ALIVE');
  }

  console.log('\n✅ Test players reset! Ready to test.');
  console.log('\nTest credentials:');
  console.log('  Lucien Bratton - PIN: 0408 (targets Isabella)');
  console.log('  Isabella Robinson - PIN: 7416');
}

resetTestPlayers().catch(console.error);
