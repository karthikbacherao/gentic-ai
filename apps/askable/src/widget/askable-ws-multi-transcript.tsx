/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';
import type { WsMultiChatMessage } from '@repo/lib/hooks/useAskableWsMulti';

type AskableWsMultiTranscriptProps = {
  messages: WsMultiChatMessage[];
  isStreaming: boolean;
};

export function AskableWsMultiTranscript({ messages, isStreaming }: AskableWsMultiTranscriptProps) {
  const bottomRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  if (messages.length === 0) {
    return (
      <div className="transcript">
        <div className="empty-state">Send a message to start the conversation.</div>
      </div>
    );
  }

  return (
    <div className="transcript" aria-live="polite" aria-relevant="additions text">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`bubble ${message.role}${message.streaming ? ' streaming' : ''}`}
        >
          {message.text}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
