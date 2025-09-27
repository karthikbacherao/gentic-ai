'use client';
import "regenerator-runtime/runtime";
import { useState, useEffect, useRef } from "react";
import { useChat } from "ai/react";
import StreamingAvatar, {
  AvatarQuality,
  StreamingEvents,
  TaskMode,
  TaskType,
  VoiceEmotion,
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
import { useSearchParams } from 'next/navigation';

export default function InteractiveAvatar({ lang }: { lang: string }) {

	const searchParams = useSearchParams();
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [isLoadingRepeat, setIsLoadingRepeat] = useState(false);
  const [stream, setStream] = useState<MediaStream>();
  const [debug, setDebug] = useState<string>();
  const [knowledgeId, setKnowledgeId] = useState<string>("");
  const [avatarId, setAvatarId] = useState<string>("");
  const [language, setLanguage] = useState<string>(searchParams.get("lang") ?? "en");

  const [data, setData] = useState<StartAvatarResponse>();
  const [text, setText] = useState<string>("");
  const mediaStream = useRef<HTMLVideoElement>(null);
  const avatar = useRef<StreamingAvatar | null>(null);
  const [chatMode, setChatMode] = useState("text_mode");
  const [isUserTalking, setIsUserTalking] = useState(false);

  const [spokenText, setSpokenText] = useState("");
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Speech recognition configuration
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  } = useSpeechRecognition({ continuous: true });


  function baseApiUrl() {
    return process.env.NEXT_PUBLIC_BASE_API_URL;
  }

  async function fetchAccessToken() {
    try {
      const response = await fetch("/api/get-access-token", {
        method: "POST",
      });
      const token = await response.text();

      return token;
    } catch (error) {
      console.error("Error fetching access token:", error);
    }

    return "";
  }

  async function startSession() {
    setIsLoadingSession(true);
    const newToken = await fetchAccessToken();

    avatar.current = new StreamingAvatar({
      token: newToken,
      basePath: baseApiUrl(),
    });
    avatar.current.on(StreamingEvents.AVATAR_START_TALKING, (e) => {
      console.log("Avatar started talking", e);
    });
    avatar.current.on(StreamingEvents.AVATAR_STOP_TALKING, (e) => {
      console.log("Avatar stopped talking", e);
    });
    avatar.current.on(StreamingEvents.STREAM_DISCONNECTED, () => {
      console.log("Stream disconnected");
      endSession();
    });
    avatar.current?.on(StreamingEvents.STREAM_READY, (event) => {
      console.log(">>>>> Stream ready:", event.detail);
      setStream(event.detail);
    });
    avatar.current?.on(StreamingEvents.USER_START, (event) => {
      console.log(">>>>> User started talking:", event.detail);
      setIsUserTalking(true);
    });
    avatar.current?.on(StreamingEvents.USER_STOP, (event) => {
      console.log(">>>>> User stopped talking:", event.detail);
      setIsUserTalking(false);
    });

		avatar.current?.on(StreamingEvents.USER_TALKING_MESSAGE, (message) => {
  		console.log('User talking message:', message.detail);
  		// Handle the user's message input to the avatar
		});

		avatar.current?.on(StreamingEvents.USER_END_MESSAGE, (message) => {
  		console.log('User end message:', message.detail);
  		// Handle the end of the user's message, e.g., process the user's response
		});

    try {
      const res = await avatar.current.createStartAvatar({
        quality: AvatarQuality.Low,
				avatarName: "SilasHR_public",
        //avatarName: "June_HR_public",
        //avatarName: "Eric_public_pro2_20230608",
        knowledgeId: "", // Or use a custom `knowledgeBase`.
				prompt: "be professional and formal in languge",
        voice: {
          rate: 1.5, // 0.5 ~ 1.5
          emotion: VoiceEmotion.EXCITED,
          // elevenlabsSettings: {
          //   stability: 1,
          //   similarity_boost: 1,
          //   style: 1,
          //   use_speaker_boost: false,
          // },
        },
        language: language,
        disableIdleTimeout: true,
      });

      setData(res);
      // default to voice mode
      await avatar.current?.startVoiceChat({
        useSilencePrompt: false,
      });
      setChatMode("voice_mode");
    } catch (error) {
      console.error("Error starting avatar session:", error);
    } finally {
      setIsLoadingSession(false);
    }
  }

  async function handleSpeak() {
    setIsLoadingRepeat(true);
    if (!avatar.current) {
      setDebug("Avatar API not initialized");

      return;
    }
    // speak({ text: text, task_type: TaskType.REPEAT })
    await avatar.current
      .speak({ text: text, taskType: TaskType.REPEAT, taskMode: TaskMode.SYNC })
      .catch((e) => {
        setDebug(e.message);
      });
    setIsLoadingRepeat(false);
  }
  async function handleInterrupt() {
    if (!avatar.current) {
      setDebug("Avatar API not initialized");

      return;
    }
    await avatar.current.interrupt().catch((e) => {
      setDebug(e.message);
    });
  }
  async function endSession() {
    await avatar.current?.stopAvatar();
    setStream(undefined);
  }
/*
  const handleChangeChatMode = useMemoizedFn(async (v) => {
    if (v === chatMode) {
      return;
    }
    if (v === "text_mode") {
      avatar.current?.closeVoiceChat();
    } else {
      await avatar.current?.startVoiceChat();
    }
    setChatMode(v);
  });

  const previousText = usePrevious(text);
  useEffect(() => {
    if (!previousText && text) {
      avatar.current?.startListening();
    } else if (previousText && !text) {
      avatar?.current?.stopListening();
    }
  }, [text, previousText]);
*/

  useEffect(() => {
    return () => {
      endSession();
    };
  }, []);

  useEffect(() => {
    if (stream && mediaStream.current) {
      mediaStream.current.srcObject = stream;
      mediaStream.current.onloadedmetadata = () => {
        mediaStream.current!.play();
        setDebug("Playing");
      };
    }
  }, [mediaStream, stream]);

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
