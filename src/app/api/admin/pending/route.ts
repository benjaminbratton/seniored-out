import { NextResponse } from 'next/server';
import { getPendingTags, getAliveCount } from '@/lib/sheets';

export async function GET() {
  try {
    const [pendingTags, aliveCount] = await Promise.all([
      getPendingTags(),
      getAliveCount(),
    ]);

    return NextResponse.json({
      pendingTags,
      aliveCount,
    });
  } catch (error) {
    console.error('Error fetching pending tags:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pending tags' },
      { status: 500 }
    );
  }
}
