import { redirect } from 'next/navigation';

/** Name-based discovery alias for searches like "gentic developer resources". */
export default function GenticDevelopersAliasPage() {
  redirect('/developers');
}
