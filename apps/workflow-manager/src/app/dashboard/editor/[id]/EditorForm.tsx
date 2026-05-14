'use client';

import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { saveWorkflowDefinition } from '../../workflows/actions';

const WM_FLASH: Record<string, string> = {
  skip_gemini:
    'Definition was created on disk. WM registry was skipped: set WORKFLOW_MANAGER_GEMINI_API_KEY or GEMINI_API_KEY to compile and register.',
  reg_failed: 'Definition was created on disk, but WM registration hit a database or network error. Try saving again from the editor.',
};

export default function EditorForm(props: { id: string; initialContent: string }) {
  const [content, setContent] = useState(props.initialContent);
  const [msg, setMsg] = useState<{ type: 'ok' | 'error' | 'warning'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const key = searchParams.get('wmFlash')?.trim();
    if (!key || !WM_FLASH[key]) return;
    setMsg({ type: 'warning', text: WM_FLASH[key] });
    router.replace(pathname);
  }, [pathname, router, searchParams]);

  function save() {
    setMsg(null);
    start(async () => {
      const r = await saveWorkflowDefinition(props.id, content);
      if ('error' in r) {
        setMsg({ type: 'error', text: r.error });
        return;
      }
      if (r.warning) {
        setMsg({ type: 'warning', text: r.warning });
        return;
      }
      setMsg({ type: 'ok', text: 'Saved.' });
    });
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 960 }}>
      {msg ? (
        <Alert severity={msg.type === 'ok' ? 'success' : msg.type === 'warning' ? 'warning' : 'error'} onClose={() => setMsg(null)}>
          {msg.text}
        </Alert>
      ) : null}
      <TextField
        multiline
        minRows={24}
        fullWidth
        value={content}
        onChange={(e) => setContent(e.target.value)}
        spellCheck={false}
        sx={{ fontFamily: 'ui-monospace, monospace', '& textarea': { fontFamily: 'inherit' } }}
      />
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <Button variant="contained" onClick={save} disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
        <Typography variant="caption" color="text.secondary">
          Saves to <code>content/workflows/{props.id}.md</code> (server action).
        </Typography>
      </Box>
    </Box>
  );
}
