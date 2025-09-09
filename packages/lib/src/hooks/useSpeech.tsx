import { useState, useEffect } from "react";
import { Typography } from '@mui/material';

export function useSpeech() {
  const [queue, setQueue] = useState<string[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Web Speech API
  const synth = typeof window !== "undefined" ? window.speechSynthesis : null;

  // Speak next item in queue
  useEffect(() => {
    if (queue.length > 0 && !isSpeaking && synth) {
      setIsSpeaking(true);
      const utterance = new SpeechSynthesisUtterance(queue[0]);

      utterance.onend = () => {
        setQueue((prev) => prev.slice(1)); // Remove the spoken item
        setIsSpeaking(false); // Ready for next
      };

      synth.speak(utterance);
    }
  }, [queue, isSpeaking, synth]);

  // Add text to queue
  const addToQueue = (text: string) => {
    setQueue((prev) => [...prev, text]);
  };

  // Clear queue immediately
  const clearQueue = () => {
    setQueue([]); // Clear queue
    synth?.cancel(); // Stop current speech
    setIsSpeaking(false); // Reset speaking state
  };

  // UI Component to display queue
  const SpeechTextComponent = () => (
    <div>
			<Typography variant="body1" sx={{ fontSTyle: 'italic', color: 'blue' }}>
        <strong>Speaking:</strong> {queue[0] || "Nothing"}
      </Typography>
      <p>
        <strong>Queue:</strong> {queue.slice(1).join(" | ")}
      </p>
    </div>
  );

  return { addToQueue, clearQueue, SpeechTextComponent, isSpeaking };
}
