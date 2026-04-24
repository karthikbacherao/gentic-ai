import { redirect } from 'next/navigation';

type Homepage2PageProps = {
  searchParams?: {
    option?: string;
  };
};

/** Legacy URL: v2 homepage now lives at /v2 */
export default function Homepage2Page({ searchParams }: Homepage2PageProps) {
  const option = searchParams?.option;
  redirect(option ? `/v2?option=${encodeURIComponent(option)}` : '/v2');
}
