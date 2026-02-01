import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const HEADERS = {
  STUDENT_ID: 'Student_ID',
  NAME: 'Name',
  PIN: 'PIN',
  TARGET_ID: 'Target_ID',
  TARGET_NAME: 'Target_Name',
  STATUS: 'Status',
  PROOF_IMAGE: 'Proof_Image',
  TAGGED_BY_ID: 'Tagged_By_ID',
};

async function testAssignFix() {
  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();

  const sheet = doc.sheetsByTitle['Players'];
  const rows = await sheet.getRows();

  // Find a player to test with - Isaac Martinez who has Tagged_By_ID set
  const isaac = rows.find(r => r.get(HEADERS.NAME) === 'Isaac Martinez');

  if (!isaac) {
    console.log('Isaac not found');
    return;
  }

  console.log('Before fix:');
  console.log('  Status:', isaac.get(HEADERS.STATUS));
  console.log('  Target_ID:', isaac.get(HEADERS.TARGET_ID));
  console.log('  Tagged_By_ID:', isaac.get(HEADERS.TAGGED_BY_ID));

  // Simulate what assignTarget should do - set him to IDLE first, then assign
  isaac.set(HEADERS.STATUS, 'IDLE');
  isaac.set(HEADERS.TARGET_ID, '');
  isaac.set(HEADERS.TARGET_NAME, '');
  await isaac.save();

  console.log('\nAfter setting to IDLE:');
  console.log('  Status:', isaac.get(HEADERS.STATUS));
  console.log('  Target_ID:', isaac.get(HEADERS.TARGET_ID));
  console.log('  Tagged_By_ID:', isaac.get(HEADERS.TAGGED_BY_ID));

  // Now simulate assignTarget with the fix
  const targetRow = rows.find(r => r.get(HEADERS.NAME) === 'Grace Smith');
  if (!targetRow) {
    console.log('Target not found');
    return;
  }

  // This is what the FIXED assignTarget function does:
  isaac.set(HEADERS.TARGET_ID, targetRow.get(HEADERS.STUDENT_ID));
  isaac.set(HEADERS.TARGET_NAME, targetRow.get(HEADERS.NAME));
  isaac.set(HEADERS.STATUS, 'ALIVE');
  isaac.set(HEADERS.PROOF_IMAGE, '');
  isaac.set(HEADERS.TAGGED_BY_ID, ''); // THE FIX - clear Tagged_By_ID
  await isaac.save();

  console.log('\nAfter assignTarget (with fix):');
  console.log('  Status:', isaac.get(HEADERS.STATUS));
  console.log('  Target_ID:', isaac.get(HEADERS.TARGET_ID));
  console.log('  Target_Name:', isaac.get(HEADERS.TARGET_NAME));
  console.log('  Tagged_By_ID:', isaac.get(HEADERS.TAGGED_BY_ID) || '(cleared)');
}

testAssignFix().catch(console.error);
