import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenAI } from "@langchain/openai";
import { WebBrowser } from "./browser";
import { OpenAIEmbeddings } from "@langchain/openai";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

type BrowserAgentMode = "summary" | "full_markdown" | "qa";

const LLM_PROVIDER = process.env.BROWSER_AGENT_LLM_PROVIDER || "google"; // "openai" | "google"
const EMBEDDING_PROVIDER = process.env.BROWSER_AGENT_EMBEDDINGS || "google"; // "openai" | "google"

function createLLM() {
  if (LLM_PROVIDER === "openai") {
    return new ChatOpenAI({ temperature: 0 });
  }
  return new ChatGoogleGenerativeAI({ model: "gemini-2.0-flash", temperature: 0 });
}

function createEmbeddings() {
  if (EMBEDDING_PROVIDER === "google") {
    return new GoogleGenerativeAIEmbeddings();
  }
  return new OpenAIEmbeddings();
}

export async function runBrowserAgent({ url, mode, question, headers }: { url: string; mode: BrowserAgentMode; question?: string; headers?: Record<string, string> }) {
  const model = createLLM();
  const embeddings = createEmbeddings();
  const browser = new WebBrowser({ model, embeddings, headers });

  if (mode === "summary") {
    return browser._call(`${url}, write a summary of the webpage without modifying the contents of the page and summarizing just based on the existing content`);
  }
  if (mode === "full_markdown") {
    // Ask the browser to write an article; prompt crafted to produce full markdown
    return browser._call(`${url}, create a markdown version of the webpage without modifying content of the page and being factual`);
  }
  if (mode === "qa") {
    if (!question) throw new Error("question is required for qa mode");
    return browser._call(`${url}, answer this question factually: ${question}`);
  }
  throw new Error("Unsupported mode");
}

export type { BrowserAgentMode };
