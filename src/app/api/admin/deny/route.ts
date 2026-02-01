import { NextRequest, NextResponse } from 'next/server';
import { denyTag } from '@/lib/sheets';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { targetId } = body;

    if (!targetId) {
      return NextResponse.json(
        { error: 'Target ID is required' },
        { status: 400 }
      );
    }

    const success = await denyTag(targetId);

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to deny tag or tag not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Tag denied successfully',
    });
  } catch (error) {
    console.error('Error denying tag:', error);
    return NextResponse.json(
      { error: 'Failed to deny tag' },
      { status: 500 }
    );
  }
}
