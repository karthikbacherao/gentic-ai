'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { AuthForm } from '@repo/ui/components/auth';
import type { AuthFormProps } from '@repo/ui/components/auth';
import { useAuth } from '@/contexts/AuthContext';
import { mapGenticAuthError } from '@/lib/gentic/auth-errors';
import {
  genticAuthDemoCredentials,
  genticAuthFormCopy,
  genticAuthFormIds,
  genticAuthPage,
  showGenticAuthDemoCredentials,
} from '@/cms/gentic-dashboard';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const showDemoCredentials = showGenticAuthDemoCredentials(searchParams);

  const onAuthenticate: AuthFormProps['onAuthenticate'] = async ({
    email,
    password,
    name,
    mode,
  }) => {
    const result = await login(
      email,
      password,
      mode === 'signup' ? name : undefined,
    );
    if (!result.success) {
      throw new Error(mapGenticAuthError(result.error, mode));
    }
  };

  return (
    <AuthForm
      copy={genticAuthFormCopy}
      formIds={genticAuthFormIds}
      branding={{
        headline: genticAuthPage.headline,
        tagline: genticAuthPage.tagline,
        onboardingSteps: genticAuthPage.onboardingSteps,
      }}
      demoCredentials={showDemoCredentials ? genticAuthDemoCredentials : undefined}
      onAuthenticate={onAuthenticate}
      onSuccess={() => {
        router.push(genticAuthPage.postLoginPath);
      }}
    />
  );
}
