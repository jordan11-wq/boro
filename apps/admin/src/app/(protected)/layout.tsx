import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

export const dynamic = 'force-dynamic';

/**
 * Garde serveur Node.js du back-office FastLivrô Admin (refus par défaut) :
 * - Vérifie la session distante via supabase.auth.getUser() (cookies httpOnly)
 * - Vérifie role === 'admin' dans public.profiles avant de servir toute route admin
 * - Compatible Vercel Services (Node.js runtime, sans Edge Function)
 */
export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === 'production') {
      redirect('/login?err=config');
    }
    return <>{children}</>;
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // Les cookies de session sont gérés côté client lors du login/refresh
      },
    },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || profile.role !== 'admin') {
    redirect('/login?err=forbidden');
  }

  return <>{children}</>;
}
