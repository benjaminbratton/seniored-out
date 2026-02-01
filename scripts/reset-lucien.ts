import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function resetLucien() {
  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();

  const sheet = doc.sheetsByTitle['Players'];
  const rows = await sheet.getRows();

  // Find Lucien and Isabella
  const lucien = rows.find(r => r.get('Name') === 'Lucien Bratton');
  const isabella = rows.find(r => r.get('Name') === 'Isabella Robinson');

  if (lucien && isabella) {
    // Reset Lucien to ALIVE with Isabella as target
    lucien.set('Status', 'ALIVE');
    lucien.set('Target_ID', isabella.get('Student_ID'));
    lucien.set('Target_Name', 'Isabella Robinson');
    lucien.set('Proof_Image', '');
    lucien.set('Tagged_By_ID', '');
    await lucien.save();
    console.log('Lucien reset to ALIVE with target: Isabella Robinson');

    // Reset Isabella to ALIVE
    isabella.set('Status', 'ALIVE');
    isabella.set('Tagged_By_ID', '');
    await isabella.save();
    console.log('Isabella reset to ALIVE');
  } else {
    console.log('Players not found');
    console.log('Lucien:', !!lucien);
    console.log('Isabella:', !!isabella);
  }
}

resetLucien().catch(console.error);
