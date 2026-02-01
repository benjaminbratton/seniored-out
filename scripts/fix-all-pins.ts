import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../.env.local') });

async function fixAllPins() {
  console.log('Connecting to Google Sheets...');

  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();

  console.log('Connected to:', doc.title);

  const sheet = doc.sheetsByTitle['Players'];
  const rows = await sheet!.getRows();

  console.log('Checking', rows.length, 'players for PIN issues...\n');

  let fixedCount = 0;
  const batchSize = 20;

  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, Math.min(i + batchSize, rows.length));
    let batchHasChanges = false;

    for (const row of batch) {
      const currentPin = row.get('PIN');
      const name = row.get('Name');

      // Check if PIN needs fixing (less than 4 digits or doesn't start with apostrophe for text)
      if (currentPin) {
        const pinStr = currentPin.toString();

        // If PIN is less than 4 characters, it lost leading zeros
        if (pinStr.length < 4) {
          const fixedPin = pinStr.padStart(4, '0');
          row.set('PIN', "'" + fixedPin);
          console.log('  Fixed:', name, '- PIN:', currentPin, '->', fixedPin);
          batchHasChanges = true;
          fixedCount++;
        }
      }
    }

    // Save batch if there were changes
    if (batchHasChanges) {
      for (const row of batch) {
        const currentPin = row.get('PIN');
        if (currentPin && currentPin.toString().startsWith("'")) {
          await row.save();
        }
      }
      // Rate limit pause
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    process.stdout.write(`  Processed ${Math.min(i + batchSize, rows.length)}/${rows.length} players\r`);
  }

  console.log('\n\n✅ Done! Fixed', fixedCount, 'PINs with missing leading zeros.');

  // Verify a sample
  console.log('\nVerifying sample PINs:');
  const verifyRows = await sheet!.getRows();
  for (let i = 0; i < 5; i++) {
    const row = verifyRows[i];
    console.log('  ', row.get('Name'), '- PIN:', row.get('PIN'));
  }

  // Also show Lucien
  const lucien = verifyRows.find(r => r.get('Name') === 'Lucien Bratton');
  if (lucien) {
    console.log('  ', lucien.get('Name'), '- PIN:', lucien.get('PIN'));
  }
}

fixAllPins().catch(console.error);
