import { GoogleSpreadsheet, GoogleSpreadsheetRow } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

interface Player {
  studentId: string;
  name: string;
  pin: string;
  targetId: string;
  targetName: string;
  status: string;
  proofImage: string;
  taggedById: string;
}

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

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function getDoc() {
  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();
  return doc;
}

function rowToPlayer(row: GoogleSpreadsheetRow): Player {
  return {
    studentId: row.get(HEADERS.STUDENT_ID) || '',
    name: row.get(HEADERS.NAME) || '',
    pin: row.get(HEADERS.PIN) || '',
    targetId: row.get(HEADERS.TARGET_ID) || '',
    targetName: row.get(HEADERS.TARGET_NAME) || '',
    status: row.get(HEADERS.STATUS) || '',
    proofImage: row.get(HEADERS.PROOF_IMAGE) || '',
    taggedById: row.get(HEADERS.TAGGED_BY_ID) || '',
  };
}

async function runTest() {
  const errors: string[] = [];
  const warnings: string[] = [];

  console.log('🎮 Starting Test Simulation (First 10 players only)...\n');

  const doc = await getDoc();
  const sheet = doc.sheetsByTitle['Players'];

  // Get all rows
  let rows = await sheet.getRows();
  const testRows = rows.slice(0, 10); // Only first 10 players

  console.log(`📋 Testing ${testRows.length} players\n`);

  // ========================================
  // Phase 1: Validate all player data
  // ========================================
  console.log('Phase 1: Validating player data...');

  for (const row of testRows) {
    const player = rowToPlayer(row);

    // Check for missing data
    if (!player.studentId) errors.push(`Missing Student_ID for row`);
    if (!player.name) errors.push(`Missing Name for ${player.studentId}`);
    if (!player.pin) errors.push(`Missing PIN for ${player.name}`);

    // Check PIN format
    const pinStr = String(player.pin);
    if (pinStr.length < 4) {
      warnings.push(`PIN "${player.pin}" for ${player.name} may have lost leading zeros`);
    }
  }

  console.log('✅ Phase 1 complete\n');

  // ========================================
  // Phase 2: Reset first 10 to ALIVE
  // ========================================
  console.log('Phase 2: Resetting first 10 players...');

  for (let i = 0; i < testRows.length; i++) {
    const nextIndex = (i + 1) % testRows.length;
    const targetRow = testRows[nextIndex];

    testRows[i].set(HEADERS.STATUS, 'ALIVE');
    testRows[i].set(HEADERS.TARGET_ID, targetRow.get(HEADERS.STUDENT_ID));
    testRows[i].set(HEADERS.TARGET_NAME, targetRow.get(HEADERS.NAME));
    testRows[i].set(HEADERS.PROOF_IMAGE, '');
    testRows[i].set(HEADERS.TAGGED_BY_ID, '');
    await testRows[i].save();
    await delay(1000);
    console.log(`  Reset ${testRows[i].get(HEADERS.NAME)}`);
  }

  console.log('✅ Phase 2 complete\n');
  await delay(2000);

  // Reload
  rows = await sheet.getRows();
  const freshRows = rows.slice(0, 10);

  // ========================================
  // Phase 3: Simulate 3 tag submissions
  // ========================================
  console.log('Phase 3: Submitting 3 tags...');

  for (let i = 0; i < 3; i++) {
    const taggerRow = freshRows[i];
    const taggerName = taggerRow.get(HEADERS.NAME);
    const targetId = taggerRow.get(HEADERS.TARGET_ID);

    const targetRow = freshRows.find(r => r.get(HEADERS.STUDENT_ID) === targetId);

    if (!targetRow) {
      errors.push(`Target ${targetId} not found for ${taggerName}`);
      continue;
    }

    // Check target is ALIVE
    if (targetRow.get(HEADERS.STATUS) !== 'ALIVE') {
      warnings.push(`Target ${targetRow.get(HEADERS.NAME)} is not ALIVE, skipping`);
      continue;
    }

    // Submit tag
    taggerRow.set(HEADERS.PROOF_IMAGE, `https://example.com/proof-${i}.mp4`);
    await taggerRow.save();
    await delay(1000);

    targetRow.set(HEADERS.STATUS, 'PENDING');
    targetRow.set(HEADERS.TAGGED_BY_ID, taggerRow.get(HEADERS.STUDENT_ID));
    await targetRow.save();
    await delay(1000);

    console.log(`  ✓ ${taggerName} tagged ${targetRow.get(HEADERS.NAME)}`);
  }

  console.log('✅ Phase 3 complete\n');
  await delay(2000);

  // Reload
  rows = await sheet.getRows();
  const afterTagRows = rows.slice(0, 10);

  // ========================================
  // Phase 4: Approve 2 tags, deny 1
  // ========================================
  console.log('Phase 4: Approving 2 tags, denying 1...');

  const pendingRows = afterTagRows.filter(r => r.get(HEADERS.STATUS) === 'PENDING');
  console.log(`  Found ${pendingRows.length} PENDING players`);

  if (pendingRows.length < 3) {
    warnings.push(`Expected 3 PENDING, found ${pendingRows.length}`);
  }

  // Approve first 2
  for (let i = 0; i < Math.min(2, pendingRows.length); i++) {
    const targetRow = pendingRows[i];
    const targetName = targetRow.get(HEADERS.NAME);
    const taggerId = targetRow.get(HEADERS.TAGGED_BY_ID);

    if (!taggerId) {
      errors.push(`PENDING player ${targetName} has no Tagged_By_ID`);
      continue;
    }

    const taggerRow = afterTagRows.find(r => r.get(HEADERS.STUDENT_ID) === taggerId);
    if (!taggerRow) {
      errors.push(`Tagger ${taggerId} not found`);
      continue;
    }

    // Update target to TAGGED
    targetRow.set(HEADERS.STATUS, 'TAGGED');
    await targetRow.save();
    await delay(1000);

    // Update tagger to IDLE
    taggerRow.set(HEADERS.STATUS, 'IDLE');
    taggerRow.set(HEADERS.TARGET_ID, '');
    taggerRow.set(HEADERS.TARGET_NAME, '');
    await taggerRow.save();
    await delay(1000);

    console.log(`  ✓ Approved: ${targetName} → TAGGED, tagger → IDLE`);
  }

  // Deny the third
  if (pendingRows.length >= 3) {
    const targetRow = pendingRows[2];
    const targetName = targetRow.get(HEADERS.NAME);
    const taggerId = targetRow.get(HEADERS.TAGGED_BY_ID);

    const taggerRow = afterTagRows.find(r => r.get(HEADERS.STUDENT_ID) === taggerId);

    targetRow.set(HEADERS.STATUS, 'ALIVE');
    targetRow.set(HEADERS.TAGGED_BY_ID, '');
    await targetRow.save();
    await delay(1000);

    if (taggerRow) {
      taggerRow.set(HEADERS.PROOF_IMAGE, '');
      await taggerRow.save();
      await delay(1000);
    }

    console.log(`  ✗ Denied: ${targetName} → back to ALIVE`);
  }

  console.log('✅ Phase 4 complete\n');
  await delay(2000);

  // Reload
  rows = await sheet.getRows();
  const afterApprovalRows = rows.slice(0, 10);

  // ========================================
  // Phase 5: Assign targets to IDLE players
  // ========================================
  console.log('Phase 5: Assigning targets to IDLE players...');

  const idleRows = afterApprovalRows.filter(r => r.get(HEADERS.STATUS) === 'IDLE');
  const aliveRows = afterApprovalRows.filter(r => r.get(HEADERS.STATUS) === 'ALIVE');

  console.log(`  Found ${idleRows.length} IDLE, ${aliveRows.length} ALIVE`);

  for (const playerRow of idleRows) {
    const playerId = playerRow.get(HEADERS.STUDENT_ID);
    const playerName = playerRow.get(HEADERS.NAME);

    // Check IDLE player has no target (should have been cleared)
    if (playerRow.get(HEADERS.TARGET_ID)) {
      errors.push(`IDLE player ${playerName} still has target ${playerRow.get(HEADERS.TARGET_ID)}`);
    }

    // Find available target
    const availableTargets = aliveRows.filter(r => r.get(HEADERS.STUDENT_ID) !== playerId);

    if (availableTargets.length === 0) {
      warnings.push(`No targets available for ${playerName}`);
      continue;
    }

    const targetRow = availableTargets[0];
    const targetId = targetRow.get(HEADERS.STUDENT_ID);
    const targetName = targetRow.get(HEADERS.NAME);

    // Verify target is ALIVE
    if (targetRow.get(HEADERS.STATUS) !== 'ALIVE') {
      errors.push(`Target ${targetName} is ${targetRow.get(HEADERS.STATUS)}, not ALIVE`);
      continue;
    }

    // Assign
    playerRow.set(HEADERS.TARGET_ID, targetId);
    playerRow.set(HEADERS.TARGET_NAME, targetName);
    playerRow.set(HEADERS.STATUS, 'ALIVE');
    playerRow.set(HEADERS.PROOF_IMAGE, '');
    await playerRow.save();
    await delay(1000);

    console.log(`  ✓ Assigned ${targetName} to ${playerName}`);
  }

  console.log('✅ Phase 5 complete\n');
  await delay(2000);

  // ========================================
  // Phase 6: Final validation
  // ========================================
  console.log('Phase 6: Final validation...');

  rows = await sheet.getRows();
  const finalRows = rows.slice(0, 10);

  const statusCounts: Record<string, number> = {};
  for (const row of finalRows) {
    const status = row.get(HEADERS.STATUS);
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  }

  console.log('  Status breakdown:');
  for (const [status, count] of Object.entries(statusCounts)) {
    console.log(`    ${status}: ${count}`);
  }

  // Consistency checks
  for (const row of finalRows) {
    const player = rowToPlayer(row);

    if (player.status === 'ALIVE' && !player.targetId) {
      errors.push(`ALIVE player ${player.name} has no target`);
    }

    if (player.status === 'IDLE' && player.targetId) {
      errors.push(`IDLE player ${player.name} has target ${player.targetId}`);
    }

    if (player.status === 'TAGGED' && !player.taggedById) {
      errors.push(`TAGGED player ${player.name} has no Tagged_By_ID`);
    }

    if (player.targetId === player.studentId) {
      errors.push(`Player ${player.name} is targeting themselves!`);
    }
  }

  // ========================================
  // Summary
  // ========================================
  console.log('\n' + '='.repeat(50));
  console.log('📊 TEST COMPLETE');
  console.log('='.repeat(50));

  if (errors.length > 0) {
    console.log('\n❌ ERRORS (' + errors.length + '):');
    errors.forEach(e => console.log(`  - ${e}`));
  } else {
    console.log('\n✅ No errors found!');
  }

  if (warnings.length > 0) {
    console.log('\n⚠️  WARNINGS (' + warnings.length + '):');
    warnings.forEach(w => console.log(`  - ${w}`));
  }

  return { success: errors.length === 0, errors, warnings };
}

runTest()
  .then(result => {
    console.log('\n' + (result.success ? '✅ Test passed!' : '❌ Test failed with errors'));
    process.exit(result.success ? 0 : 1);
  })
  .catch(err => {
    console.error('Test crashed:', err);
    process.exit(1);
  });
