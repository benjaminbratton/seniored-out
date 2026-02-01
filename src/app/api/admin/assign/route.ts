import { NextRequest, NextResponse } from 'next/server';
import { assignTarget } from '@/lib/sheets';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { playerId, targetId } = body;

    if (!playerId || !targetId) {
      return NextResponse.json(
        { error: 'Player ID and Target ID are required' },
        { status: 400 }
      );
    }

    const success = await assignTarget(playerId, targetId);

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to assign target. Player may not be IDLE or target may not be ALIVE.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Target assigned successfully',
    });
  } catch (error) {
    console.error('Error assigning target:', error);
    return NextResponse.json(
      { error: 'Failed to assign target' },
      { status: 500 }
    );
  }
}
