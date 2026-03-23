import { useState } from 'react';
import { useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Button, Input, Label } from '@/components/ui-elements';
import { useToast } from '@/hooks/use-toast';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast({ title: "Login Failed", description: error.message, variant: "destructive" });
    } else {
      setLocation('/dashboard');
    }
    setLoading(false);
  };

  const handleMagicLink = async () => {
    if (!email) { toast({ title: "Enter email first", variant: "destructive" }); return; }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Magic Link Sent", description: "Check your inbox." });
    }
    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto w-full py-20 px-4">
      <div className="bg-card brutalist-border p-8">
        <h1 className="text-3xl font-display mb-6">CREATOR LOGIN</h1>
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div>
            <Label>EMAIL</Label>
            <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div>
            <Label>PASSWORD</Label>
            <Input type="password" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <Button type="submit" disabled={loading} className="mt-4">LOGIN</Button>
        </form>
        
        <div className="relative my-8 border-t border-border">
          <span className="absolute left-1/2 -translate-x-1/2 -top-3 bg-card px-2 text-xs font-bold text-muted-foreground">OR</span>
        </div>
        
        <Button variant="outline" className="w-full" onClick={handleMagicLink} disabled={loading}>
          SEND MAGIC LINK
        </Button>
        
        <p className="mt-6 text-center text-xs text-muted-foreground uppercase tracking-widest">
          New here? <a href="/auth/signup" className="text-primary hover:underline font-bold">Create Account</a>
        </p>
      </div>
    </div>
  );
}

export function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      toast({ title: "Signup Failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success!", description: "Check your email to verify your account." });
    }
    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto w-full py-20 px-4">
      <div className="bg-card brutalist-border p-8">
        <h1 className="text-3xl font-display mb-6">JOIN THE DIRECTORY</h1>
        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          <div>
            <Label>EMAIL</Label>
            <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div>
            <Label>PASSWORD</Label>
            <Input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <Button type="submit" disabled={loading} className="mt-4">CREATE ACCOUNT</Button>
        </form>
        <p className="mt-6 text-center text-xs text-muted-foreground uppercase tracking-widest">
          Already registered? <a href="/auth/login" className="text-primary hover:underline font-bold">Login</a>
        </p>
      </div>
    </div>
  );
}
