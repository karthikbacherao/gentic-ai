import { redirect } from 'next/navigation';
import { askableBookDemoCms } from '@/cms/askable-book-demo';

/** Alias route — canonical path remains /book-founder-demo. */
export default function BookDemoAliasPage() {
  redirect(askableBookDemoCms.path);
}
