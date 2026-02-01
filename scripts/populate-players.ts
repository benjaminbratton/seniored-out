import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import * as dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from .env.local
dotenv.config({ path: resolve(__dirname, '../.env.local') });

// First names pool
const firstNames = [
  'Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Ethan', 'Sophia', 'Mason',
  'Isabella', 'William', 'Mia', 'James', 'Charlotte', 'Benjamin', 'Amelia',
  'Lucas', 'Harper', 'Henry', 'Evelyn', 'Alexander', 'Abigail', 'Michael',
  'Emily', 'Daniel', 'Elizabeth', 'Jacob', 'Sofia', 'Logan', 'Avery', 'Jackson',
  'Ella', 'Sebastian', 'Scarlett', 'Jack', 'Grace', 'Aiden', 'Chloe', 'Owen',
  'Victoria', 'Samuel', 'Riley', 'Ryan', 'Aria', 'Nathan', 'Lily', 'Carter',
  'Aurora', 'Luke', 'Zoey', 'Dylan', 'Penelope', 'Caleb', 'Layla', 'Isaac',
  'Nora', 'Gabriel', 'Camila', 'Julian', 'Hannah', 'Mateo', 'Addison', 'Anthony',
  'Eleanor', 'Jaxon', 'Stella', 'Lincoln', 'Bella', 'Joshua', 'Lucy', 'Christopher',
  'Paisley', 'Andrew', 'Savannah', 'Theodore', 'Claire', 'Leo', 'Skylar', 'Jayden',
  'Maya', 'Jose', 'Genesis', 'Ezra', 'Audrey', 'David', 'Aaliyah', 'Asher',
  'Caroline', 'Thomas', 'Kennedy', 'Charles', 'Kinsley', 'Josiah', 'Allison'
];

// Last names pool
const lastNames = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
  'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker',
  'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell',
  'Carter', 'Roberts', 'Turner', 'Phillips', 'Evans', 'Parker', 'Edwards', 'Collins',
  'Stewart', 'Morris', 'Murphy', 'Cook', 'Rogers', 'Morgan', 'Peterson', 'Cooper',
  'Reed', 'Bailey', 'Bell', 'Gomez', 'Kelly', 'Howard', 'Ward', 'Cox', 'Diaz',
  'Richardson', 'Wood', 'Watson', 'Brooks', 'Bennett', 'Gray', 'James'
];

function generatePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function generateEmail(firstName: string, lastName: string, index: number): string {
  return `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index}@ccaschool.edu`;
}

interface PlayerData {
  studentId: string;
  name: string;
  pin: string;
  targetId: string;
  targetName: string;
  status: string;
  proofImage: string;
  taggedById: string;
}

function generatePlayers(count: number): PlayerData[] {
  const players: PlayerData[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < count; i++) {
    let firstName: string, lastName: string, fullName: string;

    // Ensure unique names
    do {
      firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      fullName = `${firstName} ${lastName}`;
    } while (usedNames.has(fullName));

    usedNames.add(fullName);

    players.push({
      studentId: String(1001 + i),
      name: fullName,
      pin: generatePin(),
      targetId: '', // Will be set after all players are created
      targetName: '', // Will be set after all players are created
      status: 'ALIVE',
      proofImage: '',
      taggedById: '',
    });
  }

  // Create circular target chain
  // Each player targets the next player, last player targets first
  for (let i = 0; i < players.length; i++) {
    const targetIndex = (i + 1) % players.length;
    players[i].targetId = players[targetIndex].studentId;
    players[i].targetName = players[targetIndex].name;
  }

  return players;
}

async function populateSheet() {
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

  // Clear existing data by clearing the data range (more efficient)
  console.log('Clearing existing data...');
  try {
    // Get row count first
    const rows = await sheet.getRows();
    if (rows.length > 0) {
      // Clear data in bulk (A2:H101 covers all data rows)
      await sheet.clearRows({ start: 2, end: rows.length + 2 });
      console.log(`  Cleared ${rows.length} existing rows`);
    }
  } catch (e) {
    console.log('  No existing data to clear or error clearing:', (e as Error).message);
  }

  // Wait a bit for rate limit
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Generate 100 players
  console.log('Generating 100 players...');
  const players = generatePlayers(100);

  // Add players to sheet in batches
  console.log('Adding players to sheet in batches...');
  const batchSize = 20;
  const batches = [];

  for (let i = 0; i < players.length; i += batchSize) {
    batches.push(players.slice(i, i + batchSize));
  }

  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    console.log(`  Processing batch ${batchIndex + 1}/${batches.length}...`);

    const rowsData = batch.map(player => ({
      Student_ID: player.studentId,
      Name: player.name,
      PIN: player.pin,
      Target_ID: player.targetId,
      Target_Name: player.targetName,
      Status: player.status,
      Proof_Image: player.proofImage,
      Tagged_By_ID: player.taggedById,
    }));

    await sheet.addRows(rowsData);

    // Wait between batches to avoid rate limiting
    if (batchIndex < batches.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  console.log('\n✅ Successfully populated 100 players!');
  console.log('\n📋 Sample credentials for testing:');
  console.log('----------------------------------');
  for (let i = 0; i < 5; i++) {
    console.log(`Name: ${players[i].name}`);
    console.log(`PIN: ${players[i].pin}`);
    console.log(`Target: ${players[i].targetName}`);
    console.log('----------------------------------');
  }

  // Output all players for reference
  console.log('\n📄 All Player Credentials:');
  console.log('==========================');
  players.forEach((p, i) => {
    console.log(`${i + 1}. ${p.name} | PIN: ${p.pin} | Target: ${p.targetName}`);
  });
}

populateSheet().catch(console.error);
