'use client';
import { useState, useEffect, useRef, useCallback } from "react";
import { Typography } from "@mui/material";

type SpeechStatus = "idle" | "speaking" | "paused";

export function useSpeech() {
  const [queue, setQueue] = useState<string[]>([]);
  const [currentText, setCurrentText] = useState<string | null>(null);
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const speechSynthesisRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      speechSynthesisRef.current = window.speechSynthesis;
    }
  }, []);

  const speakNext = useCallback(() => {

		console.log('start queue: ', queue);
    if (!speechSynthesisRef.current || queue.length === 0) {
      setStatus("idle");
      setCurrentText(null);
      return;
    }

    const nextText = queue[0];
    setCurrentText(nextText);
    setQueue((prev) => prev.slice(1));

    const utterance = new SpeechSynthesisUtterance(nextText);
    utteranceRef.current = utterance;

    utterance.onstart = () => setStatus("speaking");
    utterance.onend = () => speakNext();
    utterance.onerror = () => speakNext(); // Skip on error

    speechSynthesisRef.current.speak(utterance);
		console.log('end queue - ', queue);
  }, [queue]);

  const addToQueue = useCallback(async (text: string) => {
    setQueue((prev) => [...prev, text]);
		console.log(queue);
    if (status === "idle") {
      speakNext();
    }
		console.log(queue);
  }, [status, speakNext]);

  const clearQueue = useCallback(() => {
    setQueue([]);
    setCurrentText(null);
    if (speechSynthesisRef.current) {
      speechSynthesisRef.current.cancel();
    }
    setStatus("idle");
  }, []);

  const pause = useCallback(() => {
    if (speechSynthesisRef.current) {
      speechSynthesisRef.current.pause();
      setStatus("paused");
    }
  }, []);

  const resume = useCallback(() => {
    if (speechSynthesisRef.current) {
      speechSynthesisRef.current.resume();
      setStatus("speaking");
    }
  }, []);

  const stop = useCallback(() => {
    if (speechSynthesisRef.current) {
      speechSynthesisRef.current.cancel();
    }
    clearQueue();
  }, [clearQueue]);

  const SpeechTextComponent = () => (
    <Typography variant="body1">
      {queue.length > 0 ? (
        <>
          {queue.map((text, index) => (
            <span key={index} style={{ color: text === currentText ? "red" : "black" }}>
              {text}{" "}
            </span>
          ))}
        </>
      ) : (
        <span style={{ color: "gray" }}>Queue is empty</span>
      )}
    </Typography>
  );

  return { addToQueue, clearQueue, pause, resume, stop, status, SpeechTextComponent };
}
