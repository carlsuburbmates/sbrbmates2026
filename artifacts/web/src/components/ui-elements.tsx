import { cn } from '@/lib/utils';
import { ButtonHTMLAttributes, InputHTMLAttributes } from 'react';

export function Button({ className, variant = 'primary', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost' }) {
  return (
    <button
      className={cn(
        "px-6 py-3 font-bold uppercase tracking-widest text-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed",
        variant === 'primary' && "bg-primary text-primary-foreground brutalist-shadow brutalist-border",
        variant === 'outline' && "bg-transparent border-2 border-border hover:border-primary hover:text-primary",
        variant === 'ghost' && "bg-transparent hover:bg-secondary text-foreground",
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full bg-background border-2 border-border p-3 text-sm font-medium focus:outline-none focus:border-primary transition-colors placeholder:text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

export function Label({ className, children, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={cn("block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2", className)} {...props}>
      {children}
    </label>
  );
}

export function Badge({ children, className, variant = 'default' }: { children: React.ReactNode, className?: string, variant?: 'default' | 'outline' | 'primary' }) {
  return (
    <span className={cn(
      "text-[10px] font-bold uppercase tracking-wider px-2 py-1 whitespace-nowrap",
      variant === 'default' && "bg-secondary text-secondary-foreground",
      variant === 'outline' && "border border-border text-muted-foreground",
      variant === 'primary' && "bg-primary text-primary-foreground",
      className
    )}>
      {children}
    </span>
  );
}
