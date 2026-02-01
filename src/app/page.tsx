import { LoginForm } from '@/components/auth/LoginForm';
import { verifySession } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function HomePage() {
  // If already logged in, redirect to game
  const session = await verifySession();
  if (session) {
    redirect('/game');
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <LoginForm />
    </main>
  );
}
