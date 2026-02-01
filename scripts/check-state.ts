import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function checkState() {
  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();

  const sheet = doc.sheetsByTitle['Players'];
  const rows = await sheet.getRows();

  console.log('First 10 players:');
  console.log('='.repeat(100));

  for (let i = 0; i < 10; i++) {
    const row = rows[i];
    const name = (row.get('Name') || '').padEnd(20);
    const status = (row.get('Status') || '').padEnd(10);
    const target = (row.get('Target_Name') || 'none').padEnd(20);
    const taggedBy = row.get('Tagged_By_ID') || 'none';
    console.log(`${name} | Status: ${status} | Target: ${target} | Tagged By: ${taggedBy}`);
  }

  // Count statuses
  const statusCounts: Record<string, number> = {};
  for (const row of rows) {
    const status = row.get('Status') || 'unknown';
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  }

  console.log('\nStatus counts (all players):');
  for (const [status, count] of Object.entries(statusCounts)) {
    console.log(`  ${status}: ${count}`);
  }
}

checkState().catch(console.error);
