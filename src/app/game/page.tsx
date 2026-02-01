import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/auth';
import { getPlayerById } from '@/lib/sheets';

export default async function GamePage() {
  const session = await verifySession();

  if (!session) {
    redirect('/');
  }

  const player = await getPlayerById(session.studentId);

  if (!player) {
    redirect('/');
  }

  // Redirect based on status
  switch (player.status) {
    case 'ALIVE':
      redirect('/game/hunt');
    case 'PENDING':
      redirect('/game/pending');
    case 'ELIMINATED':
      redirect('/game/eliminated');
    case 'DISPUTED':
      redirect('/game/pending');
    case 'IDLE':
      redirect('/game/waiting');
    default:
      redirect('/game/hunt');
  }
}
