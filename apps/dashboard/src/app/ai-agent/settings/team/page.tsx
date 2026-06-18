import { redirect } from 'next/navigation';

/** Legacy route — user management lives at /settings/users. */
export default function TeamSettingsPage() {
  redirect('/settings/users');
}
