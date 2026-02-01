import { NextRequest, NextResponse } from 'next/server';
import { approveTag } from '@/lib/sheets';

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

    const success = await approveTag(targetId);

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to approve tag or tag not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Tag approved successfully',
    });
  } catch (error) {
    console.error('Error approving tag:', error);
    return NextResponse.json(
      { error: 'Failed to approve tag' },
      { status: 500 }
    );
  }
}
