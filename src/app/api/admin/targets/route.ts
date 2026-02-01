import { NextRequest, NextResponse } from 'next/server';
import { getAvailableTargets } from '@/lib/sheets';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const excludePlayerId = searchParams.get('excludePlayerId') || undefined;

    const availableTargets = await getAvailableTargets(excludePlayerId);

    return NextResponse.json({
      availableTargets,
    });
  } catch (error) {
    console.error('Error fetching available targets:', error);
    return NextResponse.json(
      { error: 'Failed to fetch available targets' },
      { status: 500 }
    );
  }
}
