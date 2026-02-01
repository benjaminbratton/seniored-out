'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function WaitingPollerClient() {
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch('/api/player/status');
        const data = await response.json();

        // If status changed to ALIVE, we have a new target
        if (data.status === 'ALIVE') {
          router.push('/game/hunt');
          router.refresh();
        }
      } catch (error) {
        console.error('Status poll error:', error);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [router]);

  return null;
}
