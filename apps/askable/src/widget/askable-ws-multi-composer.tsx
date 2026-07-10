/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';

type PendingAttachment = {
  id: string;
  name: string;
  size: number;
};

type AskableWsMultiComposerProps = {
  disabled?: boolean;
  isStreaming?: boolean;
  enableAttachments?: boolean;
  onSend: (text: string) => void;
  onAttachFiles?: (
    files: File[],
    onProgress: (fileId: string, progressPercent: number) => void,
  ) => Promise<void>;
};

export function AskableWsMultiComposer({
  disabled = false,
  isStreaming = false,
  enableAttachments = false,
  onSend,
  onAttachFiles,
}: AskableWsMultiComposerProps) {
  const [value, setValue] = React.useState('');
  const [pendingAttachments, setPendingAttachments] = React.useState<PendingAttachment[]>([]);
  const [uploadProgress, setUploadProgress] = React.useState<Record<string, number>>({});
  const [uploading, setUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const canSend = value.trim().length > 0 && !disabled && !isStreaming;

  const handleSend = () => {
    if (!canSend) {
      return;
    }
    onSend(value);
    setValue('');
    setPendingAttachments([]);
    setUploadProgress({});
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSend();
    }
  };

  const handleFilesSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) {
      return;
    }
    const normalized = files.map((file) => ({
      id: `${file.name}_${file.size}_${file.lastModified}`,
      name: file.name,
      size: file.size,
    }));
    setPendingAttachments(normalized);
    setUploadProgress({});
    if (onAttachFiles) {
      setUploading(true);
      try {
        await onAttachFiles(files, (fileId, progressPercent) => {
          setUploadProgress((prev) => ({ ...prev, [fileId]: progressPercent }));
        });
      } finally {
        setUploading(false);
      }
    }
    event.target.value = '';
  };

  return (
    <div className="composer">
      {pendingAttachments.length > 0 ? (
        <div className="attachment-chips" aria-label="Selected attachments" data-testid="awm-attachment-chips">
          {pendingAttachments.map((file) => (
            <span key={file.id} className="chip">
              {file.name}
              {typeof uploadProgress[file.id] === 'number'
                ? ` (${Math.round(uploadProgress[file.id])}%)`
                : uploading
                  ? ' (uploading...)'
                  : ''}
            </span>
          ))}
        </div>
      ) : null}
      <div className="composer-row">
        <button
          type="button"
          className="attach-btn"
          disabled={!enableAttachments || disabled || uploading}
          title={
            enableAttachments
              ? 'Attach image, audio, or video (upload wiring in progress)'
              : 'Attachments disabled'
          }
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach file"
        >
          +
        </button>
        <input
          ref={fileInputRef}
          type="file"
          hidden
          multiple
          accept="image/jpeg,image/png,image/webp,audio/wav,audio/mpeg,audio/webm,video/mp4,video/webm"
          onChange={handleFilesSelected}
        />
        <div className="composer-input-wrap">
          <input
            type="text"
            className="composer-input"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isStreaming ? 'Agent is responding…' : 'Type a message'}
            disabled={disabled || uploading}
            aria-label="Message input"
          />
          <button
            type="button"
            className="composer-enter-btn"
            disabled={!canSend || uploading}
            onClick={handleSend}
            aria-label="Send message"
            title="Send (Enter)"
          >
            <svg
              className="composer-enter-icon"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              aria-hidden="true"
              focusable="false"
            >
              <path
                fill="currentColor"
                d="M19 7v4H5.83l3.58-3.59L8 6l-6 6 6 6 1.41-1.41L5.83 13H21V7h-2z"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
