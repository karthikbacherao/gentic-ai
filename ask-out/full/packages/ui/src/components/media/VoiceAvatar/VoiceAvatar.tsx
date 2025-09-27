'use client';
import React, { useEffect, useState } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { useChat } from 'ai/react';
import { useSpeech } from '@repo/lib/hooks/useSpeech';
import { 
  Button, 
  Stack, 
  Typography, 
  Paper, 
  CircularProgress,
  Box,
  BoxProps
} from '@mui/material';
import { VoiceAvatarCustomizations } from './customizations';

// Extracts only new, completed sentences for speech queue
const extractNewChunk = (text: string, lastLength: number): string => {
  const newText = text.slice(lastLength); // Get new text part
  const sentences = newText.match(/[^.!?]+[.!?]/g); // Find complete sentences
  return sentences ? sentences[0] : ''; // Return first complete sentence
};

export interface VoiceAvatarProps {
  /**
   * The variant of the voice avatar component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The title of the voice assistant
   * @default '🎙️ AI Voice Assistant'
   */
  title?: string;
  /**
   * Whether to show the transcript
   * @default true
   */
  showTranscript?: boolean;
  /**
   * Whether to show the AI response
   * @default true
   */
  showResponse?: boolean;
  /**
   * Whether to show the speech queue controls
   * @default true
   */
  showQueueControls?: boolean;
  /**
   * Whether to center the component
   * @default true
   */
  centered?: boolean;
  /**
   * Callback when listening starts
   */
  onListeningStart?: () => void;
  /**
   * Callback when listening stops
   */
  onListeningStop?: () => void;
  /**
   * Callback when AI response is received
   */
  onResponseReceived?: (response: string) => void;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  title: '🎙️ AI Voice Assistant',
  showTranscript: true,
  showResponse: true,
  showQueueControls: true,
  centered: true,
};

export const VoiceAvatar: React.FC<VoiceAvatarProps> = (props) => {
  const {
    variant = defaultProps.variant,
    title = defaultProps.title,
    showTranscript = defaultProps.showTranscript,
    showResponse = defaultProps.showResponse,
    showQueueControls = defaultProps.showQueueControls,
    centered = defaultProps.centered,
    onListeningStart,
    onListeningStop,
    onResponseReceived,
    containerSx,
  } = props;

  const { transcript, listening, resetTranscript, startListening, stopListening } = useSpeechRecognition();
  const { messages, input, handleSubmit, isLoading, append } = useChat();
  const { isSpeaking, addToQueue, clearQueue, SpeechTextComponent } = useSpeech();
  const [currentResponse, setCurrentResponse] = useState('');
  const [lastProcessedMessage, setLastProcessedMessage] = useState('');
  const [lastProcessedLength, setLastProcessedLength] = useState(0);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  const customizations = VoiceAvatarCustomizations[variant] || VoiceAvatarCustomizations.common;

  // Move to next message when speaking ends
  useEffect(() => {
    if (!isSpeaking && currentMessageIndex < messages.length) {
      setCurrentMessageIndex((prev) => prev + 1);
      setLastProcessedLength(0); // Reset tracking for the next message
    }
  }, [isSpeaking, currentMessageIndex, messages.length]);

  // Automatically send user transcript when speech stops
  useEffect(() => {
    if (!listening && transcript) {
      append({ role: 'user', content: transcript }); // Send to AI model
      onListeningStop?.();
    }
  }, [listening, transcript, append, onListeningStop]);

  useEffect(() => {
    if (messages.length === 0 || currentMessageIndex === messages.length) {
      return;
    }

    if (messages[currentMessageIndex]?.role === 'user') {
      setCurrentMessageIndex((prev) => prev + 1);
      return;
    }

    if (!isLoading && currentMessageIndex < messages.length) {
      const latestMessage = messages[currentMessageIndex].content;

      if (latestMessage.length === lastProcessedLength) {
        setLastProcessedLength(0);
        setCurrentMessageIndex((prev) => prev + 1);
        return;
      }

      if (latestMessage.length > lastProcessedLength) {
        const newChunk = extractNewChunk(latestMessage, lastProcessedLength);
        if (!newChunk || !newChunk.length) return;

        addToQueue(newChunk);
        setCurrentResponse(newChunk);
        setLastProcessedLength(lastProcessedLength + newChunk.length);
        onResponseReceived?.(newChunk);
      }
    }
  }, [messages, isLoading, lastProcessedLength, addToQueue, currentMessageIndex, onResponseReceived]);

  const handleStartListening = () => {
    console.log('start listening');
    resetTranscript();
    clearQueue();
    onListeningStart?.();
    SpeechRecognition.startListening({
      continuous: false,
    });
  };

  const handleInterrupt = () => {
    stopListening();
    clearQueue();
    onListeningStop?.();
  };

  return (
    <Box 
      sx={{
        display: 'flex',
        justifyContent: centered ? 'center' : 'flex-start',
        ...containerSx,
      }}
    >
      <Paper sx={customizations.container}>
        <Typography variant="h5" sx={customizations.title}>
          {title}
        </Typography>

        <Typography 
          variant="body1" 
          sx={{
            ...customizations.statusText,
            color: listening ? customizations.listeningColor : customizations.idleColor,
          }}
        >
          {listening ? 'Listening...' : 'Press the mic to start speaking'}
        </Typography>

        <Box sx={customizations.buttonContainer}>
          <Button 
            variant="contained" 
            color="primary" 
            onClick={handleStartListening} 
            disabled={listening}
            sx={customizations.primaryButton}
          >
            Ask a Question
          </Button>
          <Button 
            variant="outlined" 
            color="secondary" 
            onClick={handleInterrupt} 
            sx={customizations.secondaryButton}
          >
            Interrupt Assistant
          </Button>
        </Box>

        {showTranscript && transcript && (
          <Typography variant="body1" sx={customizations.transcript}>
            Your Speech: {transcript}
          </Typography>
        )}

        {isLoading && <CircularProgress sx={customizations.loader} />}

        {showResponse && (
          <>
            <Typography variant="body1" sx={customizations.responseLabel}>
              AI Response:
            </Typography>
            <Typography variant="body2" sx={customizations.responseText}>
              {currentResponse ? currentResponse : 'Waiting for AI response...'}
            </Typography>
          </>
        )}

        <SpeechTextComponent />

        {showQueueControls && (
          <Button 
            variant="outlined" 
            color="error" 
            onClick={clearQueue} 
            sx={customizations.clearButton}
          >
            Clear Speech Queue
          </Button>
        )}
      </Paper>
    </Box>
  );
};

VoiceAvatar.defaultProps = defaultProps;

export default VoiceAvatar; 