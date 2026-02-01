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

// Rate limiting helper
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

async function runFullSimulation() {
  const errors: string[] = [];
  const warnings: string[] = [];
  const stats = {
    totalPlayers: 0,
    tagsSubmitted: 0,
    tagsApproved: 0,
    tagsDenied: 0,
    targetsAssigned: 0,
    loginsTested: 0,
  };

  console.log('🎮 Starting Full Simulation...\n');

  const doc = await getDoc();
  const sheet = doc.sheetsByTitle['Players'];

  // Get all rows once
  let rows = await sheet.getRows();
  stats.totalPlayers = rows.length;

  // ========================================
  // Phase 1: Test all logins (in-memory only)
  // ========================================
  console.log('📋 Phase 1: Testing all player logins...');

  for (const row of rows) {
    const player = rowToPlayer(row);

    if (!player.name || !player.pin) {
      errors.push(`LOGIN FAIL: Player ${player.studentId} missing name or PIN`);
      continue;
    }

    // Check PIN format (should be 4 digits)
    const pinStr = String(player.pin);
    if (!/^\d{4}$/.test(pinStr) && !/^\d{1,3}$/.test(pinStr)) {
      // Allow 1-3 digit PINs that could be leading-zero issues
      if (pinStr.length < 1 || pinStr.length > 4) {
        errors.push(`LOGIN FAIL: Player ${player.name} (${player.studentId}) has invalid PIN format: "${player.pin}" (length: ${pinStr.length})`);
        continue;
      }
    }

    // Check for leading zero issue (PIN stored as number)
    if (pinStr.length < 4 && !pinStr.startsWith("'")) {
      warnings.push(`PIN WARNING: Player ${player.name} (${player.studentId}) PIN "${player.pin}" may have lost leading zeros`);
    }

    stats.loginsTested++;
  }
  console.log(`✅ Tested ${stats.loginsTested}/${stats.totalPlayers} logins`);

  // ========================================
  // Phase 2: Reset to clean state using batch
  // ========================================
  console.log('\n🔄 Phase 2: Resetting all players to ALIVE with circular targets...');

  // Build batch update data
  for (let i = 0; i < rows.length; i++) {
    const nextIndex = (i + 1) % rows.length;
    const targetRow = rows[nextIndex];

    rows[i].set(HEADERS.STATUS, 'ALIVE');
    rows[i].set(HEADERS.TARGET_ID, targetRow.get(HEADERS.STUDENT_ID));
    rows[i].set(HEADERS.TARGET_NAME, targetRow.get(HEADERS.NAME));
    rows[i].set(HEADERS.PROOF_IMAGE, '');
    rows[i].set(HEADERS.TAGGED_BY_ID, '');
  }

  // Save in batches of 10 with delays
  console.log('  Saving in batches...');
  for (let i = 0; i < rows.length; i += 10) {
    const batch = rows.slice(i, i + 10);
    await Promise.all(batch.map(r => r.save()));
    process.stdout.write(`  ${Math.min(i + 10, rows.length)}/${rows.length}\r`);
    await delay(1500); // 1.5 second between batches
  }
  console.log(`\n✅ Reset ${rows.length} players`);

  // Reload rows
  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // Phase 3: Simulate tag submissions (10 players)
  // ========================================
  console.log('\n🎯 Phase 3: Simulating 10 tag submissions...');

  const alivePlayers = rows.filter(r => r.get(HEADERS.STATUS) === 'ALIVE');
  const taggers = alivePlayers.slice(0, 10);

  for (const taggerRow of taggers) {
    const taggerId = taggerRow.get(HEADERS.STUDENT_ID);
    const taggerName = taggerRow.get(HEADERS.NAME);
    const targetId = taggerRow.get(HEADERS.TARGET_ID);

    if (!targetId) {
      errors.push(`TAG SUBMIT FAIL: Tagger ${taggerName} has no target assigned`);
      continue;
    }

    const targetRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === targetId);
    if (!targetRow) {
      errors.push(`TAG SUBMIT FAIL: Target ${targetId} not found`);
      continue;
    }

    const targetStatus = targetRow.get(HEADERS.STATUS);
    if (targetStatus !== 'ALIVE') {
      warnings.push(`TAG SUBMIT SKIP: Target ${targetId} is ${targetStatus}, not ALIVE`);
      continue;
    }

    // Submit tag
    taggerRow.set(HEADERS.PROOF_IMAGE, `https://example.com/proof-${taggerId}.mp4`);
    targetRow.set(HEADERS.STATUS, 'PENDING');
    targetRow.set(HEADERS.TAGGED_BY_ID, taggerId);

    await taggerRow.save();
    await delay(500);
    await targetRow.save();
    await delay(500);

    stats.tagsSubmitted++;
    console.log(`  ✓ ${taggerName} tagged ${targetRow.get(HEADERS.NAME)}`);
  }

  console.log(`✅ Submitted ${stats.tagsSubmitted} tags`);

  // Reload rows
  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // Phase 4: Approve half, deny half
  // ========================================
  console.log('\n✅ Phase 4: Admin approving/denying tags...');

  const pendingRows = rows.filter(r => r.get(HEADERS.STATUS) === 'PENDING');
  const toApprove = pendingRows.slice(0, Math.ceil(pendingRows.length / 2));
  const toDeny = pendingRows.slice(Math.ceil(pendingRows.length / 2));

  // Approve
  for (const targetRow of toApprove) {
    const targetId = targetRow.get(HEADERS.STUDENT_ID);
    const targetName = targetRow.get(HEADERS.NAME);
    const taggerId = targetRow.get(HEADERS.TAGGED_BY_ID);

    if (!taggerId) {
      errors.push(`APPROVE FAIL: Target ${targetName} has no Tagged_By_ID`);
      continue;
    }

    const taggerRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === taggerId);
    if (!taggerRow) {
      errors.push(`APPROVE FAIL: Tagger ${taggerId} not found`);
      continue;
    }

    // Update target to TAGGED
    targetRow.set(HEADERS.STATUS, 'TAGGED');
    await targetRow.save();
    await delay(500);

    // Update tagger to IDLE
    taggerRow.set(HEADERS.STATUS, 'IDLE');
    taggerRow.set(HEADERS.TARGET_ID, '');
    taggerRow.set(HEADERS.TARGET_NAME, '');
    await taggerRow.save();
    await delay(500);

    stats.tagsApproved++;
    console.log(`  ✓ Approved: ${targetName} is now TAGGED, tagger is IDLE`);
  }

  // Deny
  for (const targetRow of toDeny) {
    const targetId = targetRow.get(HEADERS.STUDENT_ID);
    const targetName = targetRow.get(HEADERS.NAME);
    const taggerId = targetRow.get(HEADERS.TAGGED_BY_ID);

    const taggerRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === taggerId);

    // Reset target to ALIVE
    targetRow.set(HEADERS.STATUS, 'ALIVE');
    targetRow.set(HEADERS.TAGGED_BY_ID, '');
    await targetRow.save();
    await delay(500);

    // Clear tagger's proof
    if (taggerRow) {
      taggerRow.set(HEADERS.PROOF_IMAGE, '');
      await taggerRow.save();
      await delay(500);
    }

    stats.tagsDenied++;
    console.log(`  ✗ Denied: ${targetName} is back to ALIVE`);
  }

  console.log(`✅ Approved ${stats.tagsApproved}, Denied ${stats.tagsDenied}`);

  // Reload rows
  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // Phase 5: Assign new targets to IDLE players
  // ========================================
  console.log('\n🎯 Phase 5: Assigning new targets to IDLE players...');

  const idleRows = rows.filter(r => r.get(HEADERS.STATUS) === 'IDLE');
  const aliveRows = rows.filter(r => r.get(HEADERS.STATUS) === 'ALIVE');

  console.log(`  Found ${idleRows.length} IDLE players, ${aliveRows.length} ALIVE targets`);

  for (const playerRow of idleRows) {
    const playerId = playerRow.get(HEADERS.STUDENT_ID);
    const playerName = playerRow.get(HEADERS.NAME);

    // Find an available target
    const availableTargets = aliveRows.filter(r => r.get(HEADERS.STUDENT_ID) !== playerId);

    if (availableTargets.length === 0) {
      warnings.push(`ASSIGN WARN: No available targets for IDLE player ${playerName}`);
      continue;
    }

    // Pick random target
    const targetRow = availableTargets[Math.floor(Math.random() * availableTargets.length)];
    const targetId = targetRow.get(HEADERS.STUDENT_ID);
    const targetName = targetRow.get(HEADERS.NAME);

    // Verify target is still ALIVE
    if (targetRow.get(HEADERS.STATUS) !== 'ALIVE') {
      errors.push(`ASSIGN FAIL: Target ${targetName} is ${targetRow.get(HEADERS.STATUS)}, not ALIVE`);
      continue;
    }

    // Assign target
    playerRow.set(HEADERS.TARGET_ID, targetId);
    playerRow.set(HEADERS.TARGET_NAME, targetName);
    playerRow.set(HEADERS.STATUS, 'ALIVE');
    playerRow.set(HEADERS.PROOF_IMAGE, '');
    await playerRow.save();
    await delay(500);

    stats.targetsAssigned++;
    console.log(`  ✓ Assigned ${targetName} to ${playerName}`);
  }

  console.log(`✅ Assigned ${stats.targetsAssigned} new targets`);

  // Reload rows for final validation
  await delay(2000);
  rows = await sheet.getRows();

  // ========================================
  // Phase 6: Final state validation
  // ========================================
  console.log('\n🔍 Phase 6: Validating final state...');

  const statusCounts: Record<string, number> = {};
  for (const row of rows) {
    const status = row.get(HEADERS.STATUS);
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  }

  console.log('  Status breakdown:');
  for (const [status, count] of Object.entries(statusCounts)) {
    console.log(`    ${status}: ${count}`);
  }

  // Consistency checks
  for (const row of rows) {
    const player = rowToPlayer(row);

    // ALIVE players should have a target
    if (player.status === 'ALIVE' && !player.targetId) {
      errors.push(`CONSISTENCY: ALIVE player ${player.name} (${player.studentId}) has no target`);
    }

    // IDLE players should NOT have a target
    if (player.status === 'IDLE' && player.targetId) {
      errors.push(`CONSISTENCY: IDLE player ${player.name} (${player.studentId}) still has target ${player.targetId}`);
    }

    // PENDING players should have taggedById
    if (player.status === 'PENDING' && !player.taggedById) {
      errors.push(`CONSISTENCY: PENDING player ${player.name} (${player.studentId}) has no Tagged_By_ID`);
    }

    // TAGGED players should have taggedById
    if (player.status === 'TAGGED' && !player.taggedById) {
      errors.push(`CONSISTENCY: TAGGED player ${player.name} (${player.studentId}) has no Tagged_By_ID`);
    }

    // Check for self-targeting
    if (player.targetId && player.targetId === player.studentId) {
      errors.push(`CONSISTENCY: Player ${player.name} (${player.studentId}) is targeting themselves!`);
    }

    // Check target exists and is valid
    if (player.status === 'ALIVE' && player.targetId) {
      const targetRow = rows.find(r => r.get(HEADERS.STUDENT_ID) === player.targetId);
      if (!targetRow) {
        errors.push(`CONSISTENCY: Player ${player.name}'s target ${player.targetId} does not exist`);
      } else {
        const targetStatus = targetRow.get(HEADERS.STATUS);
        if (targetStatus !== 'ALIVE' && targetStatus !== 'PENDING') {
          warnings.push(`CONSISTENCY: Player ${player.name}'s target ${player.targetName} is ${targetStatus}`);
        }
      }
    }
  }

  // ========================================
  // Summary
  // ========================================
  console.log('\n' + '='.repeat(50));
  console.log('📊 SIMULATION COMPLETE');
  console.log('='.repeat(50));
  console.log(`Total players: ${stats.totalPlayers}`);
  console.log(`Logins tested: ${stats.loginsTested}`);
  console.log(`Tags submitted: ${stats.tagsSubmitted}`);
  console.log(`Tags approved: ${stats.tagsApproved}`);
  console.log(`Tags denied: ${stats.tagsDenied}`);
  console.log(`Targets assigned: ${stats.targetsAssigned}`);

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

  return {
    success: errors.length === 0,
    errors,
    warnings,
    stats,
  };
}

// Run the simulation
runFullSimulation()
  .then(result => {
    console.log('\n' + (result.success ? '✅ Simulation passed!' : '❌ Simulation failed with errors'));
    process.exit(result.success ? 0 : 1);
  })
  .catch(err => {
    console.error('Simulation crashed:', err);
    process.exit(1);
  });
