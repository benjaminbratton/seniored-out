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

// Simulates the actual approveTag function logic with the fix
async function simulateApproveTag(
  rows: GoogleSpreadsheetRow[],
  targetId: string,
  errors: string[]
): Promise<boolean> {
  const targetRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === targetId);
  if (!targetRow || targetRow.get(HEADERS.STATUS) !== 'PENDING') {
    errors.push(`APPROVE: Target ${targetId} not PENDING`);
    return false;
  }

  const taggerId = targetRow.get(HEADERS.TAGGED_BY_ID);
  const taggerRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === taggerId);

  // Update target to TAGGED
  targetRow.set(HEADERS.STATUS, 'TAGGED');
  await targetRow.save();
  await delay(800);

  // Only set tagger to IDLE if they're still ALIVE
  if (taggerRow) {
    const taggerStatus = taggerRow.get(HEADERS.STATUS);
    if (taggerStatus === 'ALIVE') {
      taggerRow.set(HEADERS.STATUS, 'IDLE');
      taggerRow.set(HEADERS.TARGET_ID, '');
      taggerRow.set(HEADERS.TARGET_NAME, '');
      await taggerRow.save();
      await delay(800);
    }
  }

  return true;
}

// Simulates the actual denyTag function logic
async function simulateDenyTag(
  rows: GoogleSpreadsheetRow[],
  targetId: string,
  errors: string[]
): Promise<boolean> {
  const targetRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === targetId);
  if (!targetRow || targetRow.get(HEADERS.STATUS) !== 'PENDING') {
    errors.push(`DENY: Target ${targetId} not PENDING`);
    return false;
  }

  const taggerId = targetRow.get(HEADERS.TAGGED_BY_ID);
  const taggerRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === taggerId);

  // Reset target to ALIVE
  targetRow.set(HEADERS.STATUS, 'ALIVE');
  targetRow.set(HEADERS.TAGGED_BY_ID, '');
  await targetRow.save();
  await delay(800);

  // Clear tagger's proof
  if (taggerRow) {
    taggerRow.set(HEADERS.PROOF_IMAGE, '');
    await taggerRow.save();
    await delay(800);
  }

  return true;
}

// Simulates the actual assignTarget function logic with the fix
async function simulateAssignTarget(
  rows: GoogleSpreadsheetRow[],
  playerId: string,
  targetId: string,
  errors: string[]
): Promise<boolean> {
  const playerRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === playerId);
  const targetRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === targetId);

  if (!playerRow || !targetRow) {
    errors.push(`ASSIGN: Player ${playerId} or target ${targetId} not found`);
    return false;
  }

  if (playerRow.get(HEADERS.STATUS) !== 'IDLE') {
    errors.push(`ASSIGN: Player ${playerId} is ${playerRow.get(HEADERS.STATUS)}, not IDLE`);
    return false;
  }

  if (targetRow.get(HEADERS.STATUS) !== 'ALIVE') {
    errors.push(`ASSIGN: Target ${targetId} is ${targetRow.get(HEADERS.STATUS)}, not ALIVE`);
    return false;
  }

  // Apply the fix - clear Tagged_By_ID
  playerRow.set(HEADERS.TARGET_ID, targetId);
  playerRow.set(HEADERS.TARGET_NAME, targetRow.get(HEADERS.NAME));
  playerRow.set(HEADERS.STATUS, 'ALIVE');
  playerRow.set(HEADERS.PROOF_IMAGE, '');
  playerRow.set(HEADERS.TAGGED_BY_ID, ''); // THE FIX
  await playerRow.save();
  await delay(800);

  return true;
}

// Simulates tag submission
async function simulateTagSubmit(
  rows: GoogleSpreadsheetRow[],
  taggerId: string,
  errors: string[],
  warnings: string[]
): Promise<boolean> {
  const taggerRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === taggerId);
  if (!taggerRow) {
    errors.push(`TAG: Tagger ${taggerId} not found`);
    return false;
  }

  if (taggerRow.get(HEADERS.STATUS) !== 'ALIVE') {
    warnings.push(`TAG: Tagger ${taggerId} is ${taggerRow.get(HEADERS.STATUS)}, not ALIVE`);
    return false;
  }

  const targetId = taggerRow.get(HEADERS.TARGET_ID);
  if (!targetId) {
    errors.push(`TAG: Tagger ${taggerId} has no target`);
    return false;
  }

  const targetRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === targetId);
  if (!targetRow) {
    errors.push(`TAG: Target ${targetId} not found`);
    return false;
  }

  if (targetRow.get(HEADERS.STATUS) === 'PENDING') {
    warnings.push(`TAG: Target ${targetId} already PENDING`);
    return false;
  }

  if (targetRow.get(HEADERS.STATUS) !== 'ALIVE') {
    warnings.push(`TAG: Target ${targetId} is ${targetRow.get(HEADERS.STATUS)}, not ALIVE`);
    return false;
  }

  // Submit tag
  taggerRow.set(HEADERS.PROOF_IMAGE, `https://example.com/proof-${taggerId}.mp4`);
  await taggerRow.save();
  await delay(800);

  targetRow.set(HEADERS.STATUS, 'PENDING');
  targetRow.set(HEADERS.TAGGED_BY_ID, taggerId);
  await targetRow.save();
  await delay(800);

  return true;
}

async function runComprehensiveSimulation() {
  const errors: string[] = [];
  const warnings: string[] = [];

  console.log('🎮 COMPREHENSIVE SIMULATION\n');
  console.log('Testing edge cases and complex scenarios...\n');

  const doc = await getDoc();
  const sheet = doc.sheetsByTitle['Players'];
  let rows = await sheet.getRows();

  // Use first 15 players for comprehensive testing
  const testCount = 15;
  const testRows = rows.slice(0, testCount);

  // ========================================
  // PHASE 1: Reset all test players
  // ========================================
  console.log('Phase 1: Resetting test players...');

  for (let i = 0; i < testRows.length; i++) {
    const nextIndex = (i + 1) % testRows.length;
    testRows[i].set(HEADERS.STATUS, 'ALIVE');
    testRows[i].set(HEADERS.TARGET_ID, testRows[nextIndex].get(HEADERS.STUDENT_ID));
    testRows[i].set(HEADERS.TARGET_NAME, testRows[nextIndex].get(HEADERS.NAME));
    testRows[i].set(HEADERS.PROOF_IMAGE, '');
    testRows[i].set(HEADERS.TAGGED_BY_ID, '');
    await testRows[i].save();
    await delay(800);
  }
  console.log(`✅ Reset ${testCount} players\n`);

  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // PHASE 2: Test chain tagging (A tags B, B tags C)
  // ========================================
  console.log('Phase 2: Testing chain tagging...');

  // Player 0 tags Player 1
  let success = await simulateTagSubmit(rows, rows[0].get(HEADERS.STUDENT_ID), errors, warnings);
  if (success) console.log(`  ✓ ${rows[0].get(HEADERS.NAME)} tagged ${rows[1].get(HEADERS.NAME)}`);

  // Player 1 tags Player 2 (while being PENDING)
  success = await simulateTagSubmit(rows, rows[1].get(HEADERS.STUDENT_ID), errors, warnings);
  if (success) {
    errors.push('BUG: PENDING player was able to submit a tag!');
  } else {
    console.log('  ✓ PENDING player correctly blocked from tagging');
  }

  // Player 2 tags Player 3
  success = await simulateTagSubmit(rows, rows[2].get(HEADERS.STUDENT_ID), errors, warnings);
  if (success) console.log(`  ✓ ${rows[2].get(HEADERS.NAME)} tagged ${rows[3].get(HEADERS.NAME)}`);

  // Player 3 tags Player 4
  success = await simulateTagSubmit(rows, rows[3].get(HEADERS.STUDENT_ID), errors, warnings);
  if (success) {
    errors.push('BUG: PENDING player was able to submit a tag!');
  } else {
    console.log('  ✓ PENDING player correctly blocked from tagging');
  }

  console.log('✅ Phase 2 complete\n');

  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // PHASE 3: Test approval order edge cases
  // ========================================
  console.log('Phase 3: Testing approval order...');

  // Find pending players
  const pendingRows = rows.slice(0, testCount).filter(r => r.get(HEADERS.STATUS) === 'PENDING');
  console.log(`  Found ${pendingRows.length} PENDING players`);

  // Approve first pending
  if (pendingRows.length > 0) {
    const targetId = pendingRows[0].get(HEADERS.STUDENT_ID);
    const targetName = pendingRows[0].get(HEADERS.NAME);
    success = await simulateApproveTag(rows, targetId, errors);
    if (success) console.log(`  ✓ Approved ${targetName}`);
  }

  // Approve second pending
  if (pendingRows.length > 1) {
    const targetId = pendingRows[1].get(HEADERS.STUDENT_ID);
    const targetName = pendingRows[1].get(HEADERS.NAME);
    success = await simulateApproveTag(rows, targetId, errors);
    if (success) console.log(`  ✓ Approved ${targetName}`);
  }

  console.log('✅ Phase 3 complete\n');

  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // PHASE 4: Verify IDLE players and assign targets
  // ========================================
  console.log('Phase 4: Testing target assignment...');

  const idleRows = rows.slice(0, testCount).filter(r => r.get(HEADERS.STATUS) === 'IDLE');
  const aliveRows = rows.slice(0, testCount).filter(r => r.get(HEADERS.STATUS) === 'ALIVE');

  console.log(`  Found ${idleRows.length} IDLE, ${aliveRows.length} ALIVE`);

  // Verify IDLE players have no target
  for (const row of idleRows) {
    if (row.get(HEADERS.TARGET_ID)) {
      errors.push(`IDLE player ${row.get(HEADERS.NAME)} still has Target_ID: ${row.get(HEADERS.TARGET_ID)}`);
    }
  }

  // Assign targets to IDLE players
  for (const playerRow of idleRows) {
    const playerId = playerRow.get(HEADERS.STUDENT_ID);
    const availableTargets = aliveRows.filter(r => r.get(HEADERS.STUDENT_ID) !== playerId);

    if (availableTargets.length > 0) {
      const targetRow = availableTargets[0];
      success = await simulateAssignTarget(rows, playerId, targetRow.get(HEADERS.STUDENT_ID), errors);
      if (success) {
        console.log(`  ✓ Assigned ${targetRow.get(HEADERS.NAME)} to ${playerRow.get(HEADERS.NAME)}`);
      }
    }
  }

  console.log('✅ Phase 4 complete\n');

  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // PHASE 5: Test deny flow
  // ========================================
  console.log('Phase 5: Testing deny flow...');

  // Create a new tag to deny
  const aliveForDeny = rows.slice(0, testCount).filter(r => r.get(HEADERS.STATUS) === 'ALIVE');
  if (aliveForDeny.length >= 2) {
    // Find a player with a valid target
    const tagger = aliveForDeny.find(r => {
      const targetId = r.get(HEADERS.TARGET_ID);
      const target = rows.find(t => t.get(HEADERS.STUDENT_ID) === targetId);
      return target && target.get(HEADERS.STATUS) === 'ALIVE';
    });

    if (tagger) {
      success = await simulateTagSubmit(rows, tagger.get(HEADERS.STUDENT_ID), errors, warnings);
      if (success) {
        console.log(`  ✓ ${tagger.get(HEADERS.NAME)} submitted tag`);

        // Now deny it
        const targetId = tagger.get(HEADERS.TARGET_ID);
        success = await simulateDenyTag(rows, targetId, errors);
        if (success) {
          console.log(`  ✓ Tag denied`);

          // Verify target is back to ALIVE
          const targetRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === targetId);
          if (targetRow && targetRow.get(HEADERS.STATUS) !== 'ALIVE') {
            errors.push(`Denied target should be ALIVE but is ${targetRow.get(HEADERS.STATUS)}`);
          }

          // Verify tagger's proof is cleared
          if (tagger.get(HEADERS.PROOF_IMAGE)) {
            errors.push(`Tagger's proof should be cleared after deny`);
          }
        }
      }
    }
  }

  console.log('✅ Phase 5 complete\n');

  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // PHASE 6: Self-targeting check
  // ========================================
  console.log('Phase 6: Checking for self-targeting...');

  for (const row of rows.slice(0, testCount)) {
    const player = rowToPlayer(row);
    if (player.targetId && player.targetId === player.studentId) {
      errors.push(`CRITICAL: ${player.name} is targeting themselves!`);
    }
  }

  console.log('✅ Phase 6 complete\n');

  // ========================================
  // PHASE 7: Consistency validation
  // ========================================
  console.log('Phase 7: Final consistency check...');

  rows = await sheet.getRows();
  const finalRows = rows.slice(0, testCount);

  const statusCounts: Record<string, number> = {};
  for (const row of finalRows) {
    const status = row.get(HEADERS.STATUS);
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  }

  console.log('  Status breakdown:');
  for (const [status, count] of Object.entries(statusCounts)) {
    console.log(`    ${status}: ${count}`);
  }

  // Consistency rules
  for (const row of finalRows) {
    const p = rowToPlayer(row);

    // ALIVE must have target
    if (p.status === 'ALIVE' && !p.targetId) {
      errors.push(`ALIVE player ${p.name} has no target`);
    }

    // IDLE must NOT have target
    if (p.status === 'IDLE' && p.targetId) {
      errors.push(`IDLE player ${p.name} has target ${p.targetId}`);
    }

    // TAGGED must have taggedById
    if (p.status === 'TAGGED' && !p.taggedById) {
      errors.push(`TAGGED player ${p.name} has no Tagged_By_ID`);
    }

    // PENDING must have taggedById
    if (p.status === 'PENDING' && !p.taggedById) {
      errors.push(`PENDING player ${p.name} has no Tagged_By_ID`);
    }

    // ALIVE players should not have Tagged_By_ID (unless they were reassigned - which clears it)
    // Actually after reassignment Tagged_By_ID should be cleared, so this is valid
    if (p.status === 'ALIVE' && p.taggedById) {
      warnings.push(`ALIVE player ${p.name} has stale Tagged_By_ID: ${p.taggedById}`);
    }
  }

  console.log('✅ Phase 7 complete\n');

  // ========================================
  // SUMMARY
  // ========================================
  console.log('='.repeat(60));
  console.log('📊 SIMULATION SUMMARY');
  console.log('='.repeat(60));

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

runComprehensiveSimulation()
  .then(result => {
    console.log('\n' + (result.success ? '✅ All tests passed!' : '❌ Tests failed'));
    process.exit(result.success ? 0 : 1);
  })
  .catch(err => {
    console.error('Simulation crashed:', err);
    process.exit(1);
  });
