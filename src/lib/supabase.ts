import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = 
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 
  '';

// Buat client hanya jika kredensial diatur dengan benar dan bukan placeholder default
export const supabase = (
  supabaseUrl && 
  supabaseUrl.startsWith('http') && 
  !supabaseUrl.includes('your-project-id') &&
  !supabaseUrl.includes('your-supabase-project') &&
  supabaseAnonKey && 
  supabaseAnonKey !== 'your-anon-key-here' &&
  supabaseAnonKey !== 'your-supabase-publishable-key-here' &&
  supabaseAnonKey !== 'your-publishable-key-here'
)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const isSupabaseConfigured = () => {
  return !!supabase;
};
