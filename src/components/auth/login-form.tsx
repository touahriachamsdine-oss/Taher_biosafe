'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Mail, KeyRound, LogIn, AlertTriangle, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/language-context';

const formSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

export function LoginForm() {
  const router = useRouter();
  const { login, loginAsRole } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const tr = t as (key: string, params?: Record<string, any>) => string;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setError(null);
    try {
      await login(values.email, values.password);

      toast({
        title: tr('loginSuccessTitle'),
        description: 'Welcome back!',
      });
    } catch (error: any) {
      console.error("[LOGIN] Form submission error:", error);
      const message = error.message || 'Invalid email or password';
      setError(message);
      toast({
        title: tr('loginErrorTitle'),
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive text-destructive text-sm rounded-md flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> {error}
          </div>
        )}

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground">{tr('formLabelEmail')}</FormLabel>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <FormControl>
                  <Input placeholder="you@example.com" {...field} className="pl-10" />
                </FormControl>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground">{tr('formLabelPassword')}</FormLabel>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <FormControl>
                  <Input type="password" placeholder="••••••••" {...field} className="pl-10" />
                </FormControl>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              {tr('loginButtonLoading')}
            </>
          ) : (
            <>
              <LogIn className="mr-2 h-5 w-5" />
              {tr('loginButton')}
            </>
          )}
        </Button>

        {/* Quick Login Section (MVP Mode) */}
        <div className="pt-4 border-t border-border space-y-4">
          <div className="text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Quick Login (MVP Mode)
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => loginAsRole('admin')}
              disabled={isLoading}
              className="text-[10px] sm:text-xs"
            >
              As Admin
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => loginAsRole('customer')}
              disabled={isLoading}
              className="text-[10px] sm:text-xs"
            >
              As Customer
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => loginAsRole('driver')}
              disabled={isLoading}
              className="text-[10px] sm:text-xs"
            >
              As Driver
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}
