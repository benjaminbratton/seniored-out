import { NextRequest, NextResponse } from 'next/server';
import { findPlayerByName } from '@/lib/sheets';
import { createSession, secureCompare } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, pin } = body;

    if (!name || !pin) {
      return NextResponse.json(
        { error: 'Name and PIN are required' },
        { status: 400 }
      );
    }

    const player = await findPlayerByName(name);

    if (!player) {
      // Generic error to prevent user enumeration
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Constant-time PIN comparison
    if (!secureCompare(pin.toString(), player.pin.toString())) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Create session
    await createSession(player);

    return NextResponse.json({
      success: true,
      player: {
        studentId: player.studentId,
        name: player.name,
        status: player.status,
        targetName: player.targetName,
        targetId: player.targetId,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'An error occurred during login' },
      { status: 500 }
    );
  }
}
