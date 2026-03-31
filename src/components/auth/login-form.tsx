'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import type { UserRole, CustomerTier } from '@/types';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Mail, KeyRound, LogIn, UserCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { USER_ROLES, CUSTOMER_TIERS } from '@/lib/constants';
import { useLanguage } from '@/context/language-context';

const formSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
  role: z.custom<UserRole>(val => USER_ROLES.map(r => r.value).includes(val as UserRole), {
    message: "Invalid role selected."
  }),
  tier: z.custom<CustomerTier>(val => CUSTOMER_TIERS.map(t => t.value).includes(val as CustomerTier)).optional(),
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }).optional(),
}).refine(data => data.role !== 'customer' || (data.role === 'customer' && data.tier), {
  message: "Customer tier is required if role is Customer.",
  path: ["tier"],
});

export function LoginForm() {
  const router = useRouter();
  const { loginWithNeon } = useAuth();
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
      role: 'customer',
      tier: 'standard',
      name: '',
    },
  });

  const selectedRole = form.watch("role");

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setError(null);
    console.log("LoginForm: Attempting Neon sign-in for email:", values.email);
    try {
      await loginWithNeon(values.email, values.password, values.role, values.tier, values.name);

      toast({
        title: tr('loginSuccessTitle'),
        description: tr('loginSuccessDesc', { role: values.role }),
      });
    } catch (error: any) {
      console.error("LoginForm: Neon sign-in error:", error);
      let errorMessageKey: string = 'loginErrorDefault';

      // Better Auth errors usually have a message or code
      if (error.message?.includes('credential') || error.code === 'INVALID_EMAIL_OR_PASSWORD') {
        errorMessageKey = 'loginErrorInvalidCredential';
      }

      setError(tr(errorMessageKey as any));
      toast({
        title: tr('loginErrorTitle'),
        description: tr(errorMessageKey as any),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      console.log("LoginForm: onSubmit finished.");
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
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground">{tr('formLabelName')}</FormLabel>
              <div className="relative">
                <UserCircle className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <FormControl>
                  <Input placeholder={tr('formPlaceholderName')} {...field} className="pl-10" />
                </FormControl>
              </div>
              <FormDescription>{tr('formDescName')}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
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
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground">{tr('formLabelRole')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={tr('formPlaceholderRole')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {USER_ROLES.map(role => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>{tr('loginRoleSelectionDesc')}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {selectedRole === 'customer' && (
          <FormField
            control={form.control}
            name="tier"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-foreground">{tr('formLabelTier')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={tr('formPlaceholderTier')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CUSTOMER_TIERS.map(tier => (
                      <SelectItem key={tier.value} value={tier.value}>
                        {tier.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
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
      </form>
    </Form>
  );
}
