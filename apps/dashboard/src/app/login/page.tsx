'use client';

import { useRouter } from 'next/navigation';
import { AuthForm } from '@repo/ui/components/auth';
import type { AuthFormProps } from '@repo/ui/components/auth';
import { useAuth } from '@/contexts/AuthContext';
import {
  genticAuthFormCopy,
  genticAuthFormIds,
  genticAuthPage,
} from '@/cms/gentic-dashboard';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const onAuthenticate: AuthFormProps['onAuthenticate'] = async ({
    email,
    password,
    name,
    mode,
  }) => {
    const success = await login(
      email,
      password,
      mode === 'signup' ? name : undefined,
    );
    if (!success) {
      throw new Error(genticAuthPage.authFailedMessage);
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
      onAuthenticate={onAuthenticate}
      onSuccess={() => {
        router.push(genticAuthPage.postLoginPath);
      }}
    />
  );
}
