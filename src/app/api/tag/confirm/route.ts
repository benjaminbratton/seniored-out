import { NextResponse } from 'next/server';
import { verifySession } from '@/lib/auth';
import { getPlayerById, updatePlayerStatus } from '@/lib/sheets';

export async function POST() {
  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get current player (the target being tagged)
    const player = await getPlayerById(session.studentId);

    if (!player) {
      return NextResponse.json(
        { error: 'Player not found' },
        { status: 404 }
      );
    }

    // Verify player is PENDING
    if (player.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'No pending tag to confirm' },
        { status: 400 }
      );
    }

    const taggerId = player.taggedById;

    if (!taggerId) {
      return NextResponse.json(
        { error: 'Tagger information not found' },
        { status: 400 }
      );
    }

    // Update target (current player): Status = ELIMINATED
    await updatePlayerStatus(session.studentId, {
      status: 'ELIMINATED',
    });

    // Update tagger: Status = IDLE, clear Target_ID and Target_Name
    await updatePlayerStatus(taggerId, {
      status: 'IDLE',
      targetId: null,
      targetName: null,
    });

    return NextResponse.json({
      success: true,
      message: 'Tag confirmed. You have been eliminated.',
    });
  } catch (error) {
    console.error('Tag confirm error:', error);
    return NextResponse.json(
      { error: 'An error occurred confirming the tag' },
      { status: 500 }
    );
  }
}
