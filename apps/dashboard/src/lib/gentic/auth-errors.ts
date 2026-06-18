import { genticAuthFormCopy } from '@/cms/gentic-dashboard';

export function mapGenticAuthError(
  apiError: string | undefined,
  mode: 'signin' | 'signup',
): string {
  const message = apiError?.trim() ?? '';
  const lower = message.toLowerCase();

  if (
    lower.includes('invalid login credentials') ||
    lower.includes('invalid credentials') ||
    lower.includes('invalid email or password')
  ) {
    return mode === 'signin'
      ? genticAuthFormCopy.invalidCredentialsSignIn
      : genticAuthFormCopy.authFailedMessage;
  }

  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return genticAuthFormCopy.userAlreadyRegistered;
  }

  if (lower.includes('email not confirmed') || lower.includes('confirm your email')) {
    return genticAuthFormCopy.emailNotConfirmed;
  }

  if (message) {
    return message;
  }

  return genticAuthFormCopy.authFailedMessage;
}
