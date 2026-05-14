import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from 'next/link';
import { readDefinitionMarkdown } from '@/lib/definitions-store';
import EditorForm from './EditorForm';

export default async function EditorPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  let content: string;
  try {
    content = await readDefinitionMarkdown(id);
  } catch {
    notFound();
  }
  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Button component={Link} href="/dashboard/workflows" size="small" variant="text">
          ← Definitions
        </Button>
        <Typography variant="h6" component="span">
          {id}.md
        </Typography>
      </Box>
      <Suspense fallback={null}>
        <EditorForm id={id} initialContent={content} />
      </Suspense>
    </Box>
  );
}
