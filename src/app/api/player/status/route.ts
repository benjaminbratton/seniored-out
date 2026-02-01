import { NextResponse } from 'next/server';
import { verifySession } from '@/lib/auth';
import { getPlayerById, getTaggerInfo } from '@/lib/sheets';

export async function GET() {
  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const player = await getPlayerById(session.studentId);

    if (!player) {
      return NextResponse.json(
        { error: 'Player not found' },
        { status: 404 }
      );
    }

    // Build response based on status
    const response: {
      studentId: string;
      name: string;
      status: string;
      target?: { id: string; name: string };
      pendingTag?: { proofImage: string; taggerName: string };
    } = {
      studentId: player.studentId,
      name: player.name,
      status: player.status,
    };

    // Include target info for ALIVE players
    if (player.status === 'ALIVE' && player.targetId && player.targetName) {
      response.target = {
        id: player.targetId,
        name: player.targetName,
      };
    }

    // Include pending tag info for PENDING or DISPUTED players
    if ((player.status === 'PENDING' || player.status === 'DISPUTED') && player.taggedById) {
      const taggerInfo = await getTaggerInfo(player.taggedById);

      // Get the proof image from the tagger
      const tagger = await getPlayerById(player.taggedById);

      response.pendingTag = {
        proofImage: tagger?.proofImage || '',
        taggerName: taggerInfo?.name || 'Unknown',
      };
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('Status error:', error);
    return NextResponse.json(
      { error: 'An error occurred fetching status' },
      { status: 500 }
    );
  }
}
