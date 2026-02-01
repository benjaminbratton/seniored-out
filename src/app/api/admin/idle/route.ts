import { NextResponse } from 'next/server';
import { getIdlePlayers } from '@/lib/sheets';

export async function GET() {
  try {
    const idlePlayers = await getIdlePlayers();

    return NextResponse.json({
      idlePlayers,
    });
  } catch (error) {
    console.error('Error fetching idle players:', error);
    return NextResponse.json(
      { error: 'Failed to fetch idle players' },
      { status: 500 }
    );
  }
}
