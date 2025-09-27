'use client';
import "regenerator-runtime/runtime";
import { useState, useEffect, useRef } from "react";
import { useChat } from "ai/react";
import {
  Configuration,
  StreamingAvatarApi,
  NewSessionData,
} from "@heygen/streaming-avatar";
import {
  Card,
  CardContent,
  CardActions,
  Button,
  Divider,
  CircularProgress,
  Box,
  Typography,
} from "@mui/material";
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";

export default function InteractiveAvatar({ lang }: { lang: string }) {
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [spokenText, setSpokenText] = useState("");
  const [isLoadingRepeat, setIsLoadingRepeat] = useState(false);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [debug, setDebug] = useState<string | null>(null);
  const [data, setData] = useState<NewSessionData | null>(null);
  const [text, setText] = useState<string>("");
  const [initialized, setInitialized] = useState(false);
  const mediaStream = useRef<HTMLVideoElement>(null);
  const avatar = useRef<StreamingAvatarApi | null>(null);
  const [isListening, setIsListening] = useState(false);

  const { input, append, setInput, handleSubmit, messages, isLoading } =
    useChat({
      onFinish: async (message) => {
        if (!initialized || !avatar.current) {
          setDebug("Avatar API not initialized");

          return;
        }

        chunkAndSpeakText(message.content);
        setIsLoadingChat(false);
      },
      onResponse: async (response) => {
        console.log("Received response:", messages[messages.length - 1]);
      },
      initialMessages: [
        {
          id: "1",
          role: "system",
          content: `You're Karthik Bacherao, founder of Gentic.IN, building agentic workflows powered by AI. Speak only in this language: ${lang}`,
        },
      ],
    });

  // Speech recognition configuration
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  } = useSpeechRecognition({ continuous: true });

  // Function to chunk text into speakable parts
  const chunkText = (text: string) => {
    const regex = /([^.!?]+[.!?])/g;
    const chunks = text.match(regex) || [];

    return chunks;
  };

  async function chunkAndSpeakText(text: string) {
    const chunks = chunkText(text);

    for (const chunk of chunks) {
      await handleSpeak(chunk); // Speak each chunk before moving to the next one
    }
  }

  async function fetchAccessToken() {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_WEBSITE_URL}/api/get-access-token`, { method: "POST" });
      const token = await response.text();

      return token;
    } catch (error) {
      console.error("Error fetching access token:", error);

      return "";
    }
  }

  async function endSession() {
    if (!initialized || !avatar.current) {
      setDebug("Avatar API not initialized");

      return;
    }
    await avatar.current.stopAvatar(
      { stopSessionRequest: { sessionId: data?.sessionId } },
      setDebug,
    );
    // @ts-ignore
    setStream(undefined);
  }

  async function startSession() {
    setIsLoadingSession(true);
    await updateToken();
    if (!avatar.current) {
      setDebug("Avatar API is not initialized");
      setIsLoadingSession(false);

      return;
    }

    try {
      const res = await avatar.current.createStartAvatar(
        {
          newSessionRequest: {
            quality: "low",
            avatarName: "Eric_public_pro2_20230608",
            //voice: { voiceId: "c232b782c04d445f95a2c2d82624201e" },
            // voice: { voiceId: null},
            //avatarName: "4e803aa4174f4050979c450d131a972f",
            //voice: { voiceId: "c232b782c04d445f95a2c2d82624201e" },
          },
        },
        setDebug,
      );

      setData(res);
      setStream(avatar.current.mediaStream);
    } catch (error) {
      console.error("Error starting avatar session:", error);
      setDebug("Error starting session. Custom voice may not be supported.");
    } finally {
      setIsLoadingSession(false);
    }
  }

  async function updateToken() {
    const newToken = await fetchAccessToken();

    avatar.current = new StreamingAvatarApi(
      new Configuration({ accessToken: newToken }),
    );
    avatar.current.addEventHandler("avatar_start_talking", () =>
      console.log("Avatar started talking"),
    );
    avatar.current.addEventHandler("avatar_stop_talking", () =>
      console.log("Avatar stopped talking"),
    );
    setInitialized(true);
  }

  async function handleInterrupt() {
    if (!initialized || !avatar.current) {
      setDebug("Avatar API not initialized");

      return;
    }

    await avatar.current
      .interrupt({ interruptRequest: { sessionId: data?.sessionId } })
      .catch((e) => setDebug(e.message));
  }

  async function handleSpeak(textChunk: string) {
    setIsLoadingRepeat(true);
    if (!initialized || !avatar.current) {
      setDebug("Avatar API not initialized");
      setIsLoadingRepeat(false);

      return;
    }

    await avatar.current
      .speak({ taskRequest: { text: textChunk, sessionId: data?.sessionId } })
      .catch((e) => setDebug(e.message));

    setIsLoadingRepeat(false);
  }

  useEffect(() => {
    async function init() {
      const newToken = await fetchAccessToken();

      avatar.current = new StreamingAvatarApi(
        new Configuration({ accessToken: newToken }),
      );
      setInitialized(true);
    }

    init();

    return () => {
      avatar.current?.stopAvatar({
        stopSessionRequest: { sessionId: data?.sessionId },
      });
    };
  }, []);

  useEffect(() => {
    if (stream && mediaStream.current) {
      mediaStream.current.srcObject = stream;
      mediaStream.current.onloadedmetadata = () => {
        mediaStream.current?.play();
        setDebug("Playing");
      };
    }
  }, [stream]);

  // Handle speech recognition and sending
  useEffect(() => {
    if (!listening && transcript) {
      console.log(transcript);
      append({
        role: "user",
        content: transcript,
      });
      // Send the transcript to ChatGPT when speech recognition is paused
      //setInput(transcript);
      //handleSubmit();

      resetTranscript(); // Clear the transcript after sending
      setIsListening(false);
    }
  }, [listening, transcript, resetTranscript, setInput, handleSubmit]);

  const handleStartListening = () => {
    setIsListening(true);
    resetTranscript(); // Reset any previous transcript
    //SpeechRecognition.startListening({ continuous: false });
    SpeechRecognition.startListening({
      continuous: false,
      language: lang == "tamil" ? "ta" : "en",
    });
  };

  const handleStopListening = () => {
    SpeechRecognition.stopListening();
  };

/*
  if (!browserSupportsSpeechRecognition) {
    return <span>Your browser does not support speech recognition.</span>;
  }
*/

  return (
    <Box display="flex" flexDirection="column" gap={4} width="100%">
      <Card>
        <CardContent sx={{ backgroundColor: "#000", minHeight: 500 }}>
          {stream ? (
            <Box
              alignItems="center"
              display="flex"
              height="100%"
              justifyContent="center"
              position="relative"
            >
              <video
                ref={mediaStream}
                autoPlay
                playsInline
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  maxHeight: 500,
                }}
              >
                <track kind="captions" />
              </video>
              <Box
                bottom={16}
                display="flex"
                gap={2}
                position="absolute"
                right={16}
              >
                <Button
                  color="primary"
                  variant="contained"
                  onClick={handleInterrupt}
                >
                  Interrupt
                </Button>
                <Button
                  color="secondary"
                  variant="contained"
                  onClick={endSession}
                >
                  End Session
                </Button>
              </Box>
            </Box>
          ) : !isLoadingSession ? (
            <Box
              alignItems="center"
              color="white"
              display="flex"
              flexDirection="column"
              gap={4}
              height="100%"
              justifyContent="center"
            >
              <Typography variant="h6">Click to start a session...</Typography>
              <Button
                color="primary"
                variant="contained"
                onClick={startSession}
              >
                Start
              </Button>
            </Box>
          ) : null}
        </CardContent>

        <Divider />

        <CardActions>
          <Box
            alignItems="center"
            display="flex"
            gap={2}
            justifyContent="center"
          >
            {stream ? (
              <Button
                color={isListening ? "secondary" : "primary"}
                variant="contained"
                onClick={
                  isListening ? handleStopListening : handleStartListening
                }
              >
                {isListening ? "Stop Conversation" : "Click to Speak"}
              </Button>
            ) : null}
            {isLoading && (
              <>
                {" "}
                Thinking... <CircularProgress size={24} />{" "}
              </>
            )}
            {isLoadingChat && <CircularProgress size={24} />}
          </Box>
        </CardActions>
      </Card>
    </Box>
  );
}
