import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../.env.local') });

async function addLucien() {
  console.log('Connecting to Google Sheets...');

  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();

  console.log(`Connected to: ${doc.title}`);

  const sheet = doc.sheetsByTitle['Players'];
  if (!sheet) {
    throw new Error('Players sheet not found!');
  }

  const rows = await sheet.getRows();
  console.log(`Found ${rows.length} existing players`);

  // Find the first player (who targets the second) and the last player (who targets the first)
  // We'll insert Lucien between the last player and the first player
  const firstPlayer = rows[0];
  const lastPlayer = rows[rows.length - 1];

  const firstPlayerId = firstPlayer.get('Student_ID');
  const firstPlayerName = firstPlayer.get('Name');
  const lastPlayerId = lastPlayer.get('Student_ID');

  // New student ID for Lucien (one more than the last)
  const lucienId = '1101';

  console.log(`\nInserting Lucien Bratton (ID: ${lucienId}) into the chain:`);
  console.log(`  - Lucien will target: ${firstPlayerName} (ID: ${firstPlayerId})`);
  console.log(`  - Last player (ID: ${lastPlayerId}) will now target Lucien`);

  // Add Lucien to the sheet
  await sheet.addRow({
    Student_ID: lucienId,
    Name: 'Lucien Bratton',
    PIN: '0408',
    Target_ID: firstPlayerId,
    Target_Name: firstPlayerName,
    Status: 'ALIVE',
    Proof_Image: '',
    Tagged_By_ID: '',
  });

  console.log('  ✓ Added Lucien Bratton');

  // Update the last player to target Lucien instead of the first player
  lastPlayer.set('Target_ID', lucienId);
  lastPlayer.set('Target_Name', 'Lucien Bratton');
  await lastPlayer.save();

  console.log(`  ✓ Updated ${lastPlayer.get('Name')} to target Lucien`);

  console.log('\n✅ Lucien Bratton added successfully!');
  console.log('\n📋 Lucien\'s credentials:');
  console.log('----------------------------------');
  console.log('Name: Lucien Bratton');
  console.log('PIN: 0408');
  console.log(`Target: ${firstPlayerName}`);
  console.log(`Targeted by: ${lastPlayer.get('Name')}`);
  console.log('----------------------------------');
}

addLucien().catch(console.error);
