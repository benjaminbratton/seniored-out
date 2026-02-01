import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/lib/auth';
import { getPlayerById, updatePlayerStatus } from '@/lib/sheets';

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { proofVideoUrl } = body;

    if (!proofVideoUrl) {
      return NextResponse.json(
        { error: 'Proof video is required' },
        { status: 400 }
      );
    }

    // Get tagger's current status
    const tagger = await getPlayerById(session.studentId);

    if (!tagger) {
      return NextResponse.json(
        { error: 'Player not found' },
        { status: 404 }
      );
    }

    // Verify tagger is ALIVE
    if (tagger.status !== 'ALIVE') {
      return NextResponse.json(
        { error: 'You cannot tag in your current state' },
        { status: 403 }
      );
    }

    // Verify tagger has a target
    if (!tagger.targetId) {
      return NextResponse.json(
        { error: 'You have no assigned target' },
        { status: 400 }
      );
    }

    // Get target player
    const target = await getPlayerById(tagger.targetId);

    if (!target) {
      return NextResponse.json(
        { error: 'Target not found' },
        { status: 404 }
      );
    }

    // Check if target can be tagged
    if (target.status === 'PENDING') {
      return NextResponse.json(
        { error: 'Target is already pending confirmation' },
        { status: 409 }
      );
    }

    if (target.status !== 'ALIVE') {
      return NextResponse.json(
        { error: 'Target cannot be tagged right now' },
        { status: 409 }
      );
    }

    // Store proof video on tagger's row
    await updatePlayerStatus(session.studentId, {
      proofImage: proofVideoUrl, // Using same field for video URL
    });

    // Update target: set status to PENDING, record who tagged them
    await updatePlayerStatus(tagger.targetId, {
      status: 'PENDING',
      taggedById: session.studentId,
    });

    return NextResponse.json({
      success: true,
      message: 'Tag submitted! Waiting for admin approval.',
    });
  } catch (error) {
    console.error('Tag submit error:', error);
    return NextResponse.json(
      { error: 'An error occurred submitting the tag' },
      { status: 500 }
    );
  }
}
