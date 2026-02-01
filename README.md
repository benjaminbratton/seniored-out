# Seniored Out

A mobile-first elimination game tracker built with Next.js 14+. Players hunt assigned targets, upload proof photos, and targets must confirm tags.

## Features

- **PIN-based Authentication**: Students log in with Name + PIN
- **State Machine**: ALIVE → PENDING → ELIMINATED/DISPUTED + IDLE
- **Dual Approval System**: Targets must confirm tags before elimination
- **No Auto-Inheritance**: Admin manually assigns new targets
- **Google Sheets Database**: Your spreadsheet is your admin console

## Game Flow

1. **ALIVE**: Player hunts their assigned target
2. **Tag Submitted**: Tagger uploads proof photo → Target becomes PENDING
3. **Confirmation**: Target sees the proof and must Confirm or Deny
4. **Confirm**: Target → ELIMINATED, Tagger → IDLE
5. **Deny**: Target → DISPUTED (admin investigates)
6. **IDLE**: Tagger waits for admin to assign new target

## Setup

### 1. Create Google Sheet

Create a Google Sheet named `Seniored Out` with a tab named `Players`:

| Column | Header | Description |
|--------|--------|-------------|
| A | Student_ID | Unique player ID |
| B | Name | Display name |
| C | PIN | 4-digit auth code |
| D | Target_ID | ID of assigned target |
| E | Target_Name | Name of assigned target |
| F | Status | Start everyone as `ALIVE` |
| G | Proof_Image | Leave blank |
| H | Tagged_By_ID | Leave blank |

### 2. Set Up Google Service Account

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable the **Google Sheets API**
4. Go to **Credentials** → Create **Service Account**
5. Download the JSON key file
6. Open your Google Sheet → Click **Share** → Add the service account email (from JSON) with **Editor** access

### 3. Set Up Cloudinary

1. Create a free account at [cloudinary.com](https://cloudinary.com)
2. Go to **Settings** → **Upload** → **Add Upload Preset**
3. Set the preset to **Unsigned**
4. Name it `cca_squirt_tag`
5. Note your **Cloud Name** and **Preset Name**

### 4. Configure Environment

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
GOOGLE_SHEET_ID=your-spreadsheet-id

NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloud-name
NEXT_PUBLIC_CLOUDINARY_PRESET=cca_squirt_tag

JWT_SECRET=your-secure-random-secret
```

### 5. Run the Application

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Admin Console (The Spreadsheet)

Since the app reads from Google Sheets, **your spreadsheet IS the admin console**.

### Assign New Targets
1. Find players with status `IDLE`
2. Enter a new `Target_ID` and `Target_Name`
3. Change their status back to `ALIVE`

### Resolve Disputes
1. Find players with status `DISPUTED`
2. Click the `Proof_Image` URL to view the proof
3. If valid: Change status to `ELIMINATED`
4. If invalid: Change status back to `ALIVE` and clear `Tagged_By_ID`

### Start the Game
1. Fill in all players with unique `Student_ID`, `Name`, and `PIN`
2. Set everyone's `Status` to `ALIVE`
3. Assign each player a `Target_ID` and `Target_Name` (circular chain works well)

## Deployment

Deploy to Vercel:

```bash
npm i -g vercel
vercel
```

Add your environment variables in the Vercel dashboard.

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **UI**: shadcn/ui + Tailwind CSS (dark mode)
- **Database**: Google Sheets via google-spreadsheet
- **Images**: Cloudinary
- **Auth**: JWT in HttpOnly cookies
