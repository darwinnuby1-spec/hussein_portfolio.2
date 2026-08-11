const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  console.warn('Supabase environment variables are missing.');
}

// Keep Supabase out of the source tree. The browser loads the public SDK from the CDN,
// while the project URL/key come from Vercel VITE_* environment variables at build time.
if (!window.supabase) {
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load Supabase client.'));
    document.head.appendChild(script);
  });
}

export const supabase = window.supabase.createClient(url || '', publishableKey || '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export const STORAGE_BUCKET = 'portfolio';
export const OWNER_EMAIL = 'husseinreda447@gmail.com';
