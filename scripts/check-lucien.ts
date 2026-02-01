import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function checkLucien() {
  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();

  const sheet = doc.sheetsByTitle['Players'];
  const rows = await sheet.getRows();

  const lucien = rows.find(r => r.get('Name') === 'Lucien Bratton');
  
  if (lucien) {
    console.log('Lucien Bratton:');
    console.log('  Student_ID:', lucien.get('Student_ID'));
    console.log('  Status:', lucien.get('Status'));
    console.log('  Target_ID:', lucien.get('Target_ID'));
    console.log('  Target_Name:', lucien.get('Target_Name'));
    console.log('  Tagged_By_ID:', lucien.get('Tagged_By_ID'));
    console.log('  Proof_Image:', lucien.get('Proof_Image'));
  } else {
    console.log('Lucien Bratton not found');
  }
}

checkLucien().catch(console.error);
