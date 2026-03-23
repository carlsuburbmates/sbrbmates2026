import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/use-auth';

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, '') ?? '';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BRAND_VARS: any = {
  brand_color: '#b5ff4d',
  brand_button_text: '#0a0a0a',
  brand_accent_color: '#b5ff4d',
  default_button_background: '#b5ff4d',
  default_button_background_hover: '#9ee039',
  default_button_border: 'transparent',
  default_button_text_color: '#0a0a0a',
  divider_background: '#2a2a2a',
  input_background: '#111',
  input_border: '#2a2a2a',
  input_border_focus: '#b5ff4d',
  input_border_hover: '#444',
  input_text_color: '#f5f5f5',
  input_label_color: '#aaa',
  input_placeholder_color: '#555',
  message_text_color: '#f5f5f5',
  message_error_text_color: '#ff6b6b',
  anchor_text_color: '#b5ff4d',
  anchor_text_hover_color: '#9ee039',
  background_color: 'transparent',
};

function AuthShell({ title, view }: { title: string; view: 'magic_link' | 'sign_in' }) {
  const { session, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && session) navigate('/dashboard');
  }, [session, loading, navigate]);

  const redirectTo = `${window.location.origin}${BASE}/auth/callback`;

  return (
    <div className="max-w-md mx-auto w-full py-20 px-4">
      <div className="bg-card brutalist-border p-8">
        <h1 className="text-3xl font-display mb-2">{title}</h1>
        <p className="text-xs text-muted-foreground uppercase tracking-widest mb-8">
          No password required — we'll email you a sign-in link.
        </p>
        <Auth
          supabaseClient={supabase}
          view={view}
          providers={['google']}
          appearance={{
            theme: ThemeSupa,
            variables: { default: BRAND_VARS },
            style: {
              container: { gap: '12px' },
              button: {
                fontFamily: 'var(--font-display, monospace)',
                fontWeight: '700',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                borderRadius: '0',
              },
              input: { borderRadius: '0', fontFamily: 'inherit' },
              label: {
                fontFamily: 'var(--font-display, monospace)',
                fontSize: '0.7rem',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
              },
              anchor: { fontWeight: '700' },
            },
          }}
          localization={{
            variables: {
              magic_link: {
                email_input_label: 'YOUR EMAIL',
                email_input_placeholder: 'creator@example.com',
                button_label: 'SEND MAGIC LINK',
                loading_button_label: 'SENDING...',
                link_text: 'Send a magic link instead',
                confirmation_text: 'Check your inbox for a sign-in link',
              },
              sign_in: {
                email_label: 'YOUR EMAIL',
                password_label: 'PASSWORD',
                button_label: 'SIGN IN',
                loading_button_label: 'SIGNING IN...',
                link_text: 'Already have an account? Sign in',
                email_input_placeholder: 'creator@example.com',
                password_input_placeholder: '',
              },
            },
          }}
          redirectTo={redirectTo}
          showLinks={true}
          magicLink={true}
        />
      </div>
    </div>
  );
}

export function Login() {
  return <AuthShell title="CREATOR LOGIN" view="magic_link" />;
}

export function Signup() {
  return <AuthShell title="JOIN THE DIRECTORY" view="magic_link" />;
}
