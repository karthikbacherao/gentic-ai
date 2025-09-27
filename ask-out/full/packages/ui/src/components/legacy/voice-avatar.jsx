"use client";

import React, { useEffect, useState } from "react";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";
import { useChat } from "ai/react";
import { useSpeech } from "@repo/lib/hooks/useSpeech";
import { Button, Stack, Typography, Paper, CircularProgress } from "@mui/material";

// Extracts only new, completed sentences for speech queue
const extractNewChunk = (text, lastLength) => {
	  const newText = text.slice(lastLength); // Get new text part
	  const sentences = newText.match(/[^.!?]+[.!?]/g); // Find complete sentences
	  return sentences ? sentences[0] : ""; // Return first complete sentence
};

export default function VoiceAssistant() {
  const { transcript, listening, resetTranscript, startListening, stopListening } = useSpeechRecognition();
  const { messages, input, handleSubmit, isLoading, append } = useChat();
  const { isSpeaking, addToQueue, clearQueue, SpeechTextComponent } = useSpeech();
  const [currentResponse, setCurrentResponse] = useState("");
	const [lastProcessedMessage, setLastProcessedMessage] = useState("");
  const [lastProcessedLength, setLastProcessedLength] = useState(0);
	const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  // Move to next message when speaking ends
  useEffect(() => {
    if (!isSpeaking && currentMessageIndex < messages.length) {
      setCurrentMessageIndex((prev) => prev + 1);
      setLastProcessedLength(0); // Reset tracking for the next message
    }
  }, [isSpeaking]);

  // Automatically send user transcript when speech stops
  useEffect(() => {
    if (!listening && transcript) {
      append({ role: 'user', content: transcript }); // Send to AI model
      //resetTranscript();
    }
  }, [listening, transcript, append, resetTranscript]);

  useEffect(() => {

		if (messages.length == 0 || currentMessageIndex == messages.length) {
			return;
		}

		if (messages[currentMessageIndex]?.role == "user") {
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
      }
			
    }
  }, [messages, isLoading, lastProcessedLength, addToQueue, currentMessageIndex]);

	const handleStartListening = () => {
		console.log('start listening');
		resetTranscript();
		clearQueue();
		SpeechRecognition.startListening({
			continuous: false 
		});
	};

  return (
    <Paper sx={{ p: 3, maxWidth: 500, m: "auto", textAlign: "center" }}>
      <Typography variant="h5">🎙️ AI Voice Assistant</Typography>
      
      <Typography variant="body1" sx={{ my: 2, color: listening ? "green" : "gray" }}>
        {listening ? "Listening..." : "Press the mic to start speaking"}
      </Typography>

      <Button variant="contained" color="primary" onClick={handleStartListening} disabled={listening}>
       Ask a Question 
      </Button>
      <Button variant="outlined" color="secondary" onClick={handleStartListening} sx={{ ml: 2 }}>
       Interrupt Assistant
      </Button>

      {transcript && (
        <Typography variant="body1" sx={{ mt: 2, fontStyle: "italic" }}>
          Your Speech: {transcript}
        </Typography>
      )}

      {isLoading && <CircularProgress sx={{ mt: 2 }} />}

      <Typography variant="body1" sx={{ mt: 2 }}>AI Response:</Typography>
      <Typography variant="body2" sx={{ fontStyle: "italic", color: "blue" }}>
        {currentResponse ? "" :  "Waiting for AI response..."}
      </Typography>

      <SpeechTextComponent />

      <Button variant="outlined" color="error" onClick={clearQueue} sx={{ mt: 2 }}>
        Clear Speech Queue
      </Button>
    </Paper>
  );
}
