import { redirect } from 'next/navigation';

/** Alias: /gentic/developers → Askable by Gentic AI developer index. */
export default function GenticDevelopersPathPage() {
  redirect('/developers');
}
