import { GoogleSpreadsheet, GoogleSpreadsheetRow } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';

export type PlayerStatus = 'ALIVE' | 'PENDING' | 'TAGGED' | 'ELIMINATED' | 'DISPUTED' | 'IDLE';

export interface Player {
  studentId: string;
  name: string;
  pin: string;
  targetId: string | null;
  targetName: string | null;
  status: PlayerStatus;
  proofImage: string | null;
  taggedById: string | null;
}

// Column headers in the Google Sheet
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

let cachedDoc: GoogleSpreadsheet | null = null;

async function getDoc(): Promise<GoogleSpreadsheet> {
  if (cachedDoc) {
    return cachedDoc;
  }

  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID!, serviceAccountAuth);
  await doc.loadInfo();
  cachedDoc = doc;
  return doc;
}

async function getPlayersSheet() {
  const doc = await getDoc();
  const sheet = doc.sheetsByTitle['Players'];
  if (!sheet) {
    throw new Error('Players sheet not found. Please create a sheet named "Players".');
  }
  return sheet;
}

function rowToPlayer(row: GoogleSpreadsheetRow): Player {
  return {
    studentId: row.get(HEADERS.STUDENT_ID) || '',
    name: row.get(HEADERS.NAME) || '',
    pin: row.get(HEADERS.PIN) || '',
    targetId: row.get(HEADERS.TARGET_ID) || null,
    targetName: row.get(HEADERS.TARGET_NAME) || null,
    status: (row.get(HEADERS.STATUS) as PlayerStatus) || 'ALIVE',
    proofImage: row.get(HEADERS.PROOF_IMAGE) || null,
    taggedById: row.get(HEADERS.TAGGED_BY_ID) || null,
  };
}

export async function findPlayerByName(name: string): Promise<Player | null> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  const row = rows.find(
    (r) => r.get(HEADERS.NAME)?.toLowerCase().trim() === name.toLowerCase().trim()
  );

  if (!row) return null;
  return rowToPlayer(row);
}

export async function getPlayerById(studentId: string): Promise<Player | null> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  const row = rows.find((r) => r.get(HEADERS.STUDENT_ID) === studentId);

  if (!row) return null;
  return rowToPlayer(row);
}

export async function getPlayerByIdWithRow(
  studentId: string
): Promise<{ player: Player; row: GoogleSpreadsheetRow } | null> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  const row = rows.find((r) => r.get(HEADERS.STUDENT_ID) === studentId);

  if (!row) return null;
  return { player: rowToPlayer(row), row };
}

export async function updatePlayerStatus(
  studentId: string,
  updates: Partial<{
    status: PlayerStatus;
    targetId: string | null;
    targetName: string | null;
    proofImage: string | null;
    taggedById: string | null;
  }>
): Promise<boolean> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  const row = rows.find((r) => r.get(HEADERS.STUDENT_ID) === studentId);

  if (!row) return false;

  if (updates.status !== undefined) {
    row.set(HEADERS.STATUS, updates.status);
  }
  if (updates.targetId !== undefined) {
    row.set(HEADERS.TARGET_ID, updates.targetId || '');
  }
  if (updates.targetName !== undefined) {
    row.set(HEADERS.TARGET_NAME, updates.targetName || '');
  }
  if (updates.proofImage !== undefined) {
    row.set(HEADERS.PROOF_IMAGE, updates.proofImage || '');
  }
  if (updates.taggedById !== undefined) {
    row.set(HEADERS.TAGGED_BY_ID, updates.taggedById || '');
  }

  await row.save();
  return true;
}

export async function getTargetStatus(targetId: string): Promise<PlayerStatus | null> {
  const player = await getPlayerById(targetId);
  return player?.status ?? null;
}

export async function getAllPlayers(): Promise<Player[]> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();
  return rows.map(rowToPlayer);
}

// Get the tagger info for a pending player
export async function getTaggerInfo(taggedById: string): Promise<{ name: string } | null> {
  const player = await getPlayerById(taggedById);
  if (!player) return null;
  return { name: player.name };
}

// Get count of players still alive
export async function getAliveCount(): Promise<number> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();
  return rows.filter((r) => r.get(HEADERS.STATUS) === 'ALIVE').length;
}

// Get all pending tags for admin review
export interface PendingTag {
  targetId: string;
  targetName: string;
  taggerId: string;
  taggerName: string;
  proofVideoUrl: string;
}

export async function getPendingTags(): Promise<PendingTag[]> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  const pendingTags: PendingTag[] = [];

  for (const row of rows) {
    if (row.get(HEADERS.STATUS) === 'PENDING') {
      const taggedById = row.get(HEADERS.TAGGED_BY_ID);
      if (taggedById) {
        const taggerRow = rows.find((r) => r.get(HEADERS.STUDENT_ID) === taggedById);
        if (taggerRow) {
          pendingTags.push({
            targetId: row.get(HEADERS.STUDENT_ID),
            targetName: row.get(HEADERS.NAME),
            taggerId: taggedById,
            taggerName: taggerRow.get(HEADERS.NAME),
            proofVideoUrl: taggerRow.get(HEADERS.PROOF_IMAGE) || '',
          });
        }
      }
    }
  }

  return pendingTags;
}

// Admin approves a tag
export async function approveTag(targetId: string): Promise<boolean> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  const targetRow = rows.find((r) => r.get(HEADERS.STUDENT_ID) === targetId);
  if (!targetRow || targetRow.get(HEADERS.STATUS) !== 'PENDING') {
    return false;
  }

  const taggerId = targetRow.get(HEADERS.TAGGED_BY_ID);
  const taggerRow = rows.find((r) => r.get(HEADERS.STUDENT_ID) === taggerId);

  // Update target to TAGGED
  targetRow.set(HEADERS.STATUS, 'TAGGED');
  await targetRow.save();

  // Update tagger to IDLE and clear their target
  // BUT only if the tagger is still ALIVE (not already TAGGED/ELIMINATED/PENDING themselves)
  if (taggerRow) {
    const taggerStatus = taggerRow.get(HEADERS.STATUS);
    if (taggerStatus === 'ALIVE') {
      taggerRow.set(HEADERS.STATUS, 'IDLE');
      taggerRow.set(HEADERS.TARGET_ID, '');
      taggerRow.set(HEADERS.TARGET_NAME, '');
      await taggerRow.save();
    }
    // If tagger is TAGGED/PENDING/ELIMINATED, they were already out of the game
    // so we don't change their status - they can't receive a new target anyway
  }

  return true;
}

// Admin denies a tag
export async function denyTag(targetId: string): Promise<boolean> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  const targetRow = rows.find((r) => r.get(HEADERS.STUDENT_ID) === targetId);
  if (!targetRow || targetRow.get(HEADERS.STATUS) !== 'PENDING') {
    return false;
  }

  const taggerId = targetRow.get(HEADERS.TAGGED_BY_ID);
  const taggerRow = rows.find((r) => r.get(HEADERS.STUDENT_ID) === taggerId);

  // Reset target back to ALIVE
  targetRow.set(HEADERS.STATUS, 'ALIVE');
  targetRow.set(HEADERS.TAGGED_BY_ID, '');
  await targetRow.save();

  // Clear tagger's proof
  if (taggerRow) {
    taggerRow.set(HEADERS.PROOF_IMAGE, '');
    await taggerRow.save();
  }

  return true;
}

// Get players who need new targets assigned (IDLE status)
export interface IdlePlayer {
  studentId: string;
  name: string;
}

export async function getIdlePlayers(): Promise<IdlePlayer[]> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  return rows
    .filter((r) => r.get(HEADERS.STATUS) === 'IDLE')
    .map((r) => ({
      studentId: r.get(HEADERS.STUDENT_ID),
      name: r.get(HEADERS.NAME),
    }));
}

// Get players who can be assigned as targets (ALIVE status)
export interface AvailableTarget {
  studentId: string;
  name: string;
}

export async function getAvailableTargets(excludePlayerId?: string): Promise<AvailableTarget[]> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  return rows
    .filter((r) => {
      const status = r.get(HEADERS.STATUS);
      const id = r.get(HEADERS.STUDENT_ID);
      // Only ALIVE players can be targets, exclude the player themselves
      return status === 'ALIVE' && id !== excludePlayerId;
    })
    .map((r) => ({
      studentId: r.get(HEADERS.STUDENT_ID),
      name: r.get(HEADERS.NAME),
    }));
}

// Admin assigns a new target to an IDLE player
export async function assignTarget(
  playerId: string,
  targetId: string
): Promise<boolean> {
  const sheet = await getPlayersSheet();
  const rows = await sheet.getRows();

  const playerRow = rows.find((r) => r.get(HEADERS.STUDENT_ID) === playerId);
  const targetRow = rows.find((r) => r.get(HEADERS.STUDENT_ID) === targetId);

  if (!playerRow || !targetRow) {
    return false;
  }

  // Verify player is IDLE
  if (playerRow.get(HEADERS.STATUS) !== 'IDLE') {
    return false;
  }

  // Verify target is ALIVE
  if (targetRow.get(HEADERS.STATUS) !== 'ALIVE') {
    return false;
  }

  // Assign the target and set player back to ALIVE
  playerRow.set(HEADERS.TARGET_ID, targetId);
  playerRow.set(HEADERS.TARGET_NAME, targetRow.get(HEADERS.NAME));
  playerRow.set(HEADERS.STATUS, 'ALIVE');
  playerRow.set(HEADERS.PROOF_IMAGE, ''); // Clear any old proof
  playerRow.set(HEADERS.TAGGED_BY_ID, ''); // Clear any old tagged_by reference
  await playerRow.save();

  return true;
}
