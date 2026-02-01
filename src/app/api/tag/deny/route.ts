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
        { error: 'No pending tag to deny' },
        { status: 400 }
      );
    }

    // Update player: Status = DISPUTED
    // Note: We do NOT reset to ALIVE to prevent cheating
    // Admin must investigate and resolve
    await updatePlayerStatus(session.studentId, {
      status: 'DISPUTED',
    });

    return NextResponse.json({
      success: true,
      message: 'Tag disputed. An admin will investigate.',
    });
  } catch (error) {
    console.error('Tag deny error:', error);
    return NextResponse.json(
      { error: 'An error occurred denying the tag' },
      { status: 500 }
    );
  }
}
