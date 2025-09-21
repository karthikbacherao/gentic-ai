/* eslint-disable @typescript-eslint/no-explicit-any */
import { WebBrowser } from "./browser";
import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { OpenAIEmbeddings } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

// Configuration: choose providers
const LLM_PROVIDER = process.env.BROWSER_TOOL_LLM_PROVIDER || "google"; // "openai" | "google"
const EMBEDDING_PROVIDER = process.env.BROWSER_TOOL_EMBEDDINGS || "openai"; // "openai" | "google"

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

export const browserTool = tool(
  async (input: any) => {
    const { url } = input as { url: string };
    console.info('browsing - ', url);
    const model = createLLM();
    const embeddings = createEmbeddings();
    const browse = new WebBrowser({ model, embeddings })
    console.info('starting browser');
    const response = await browse._call(`${url}, write an article`);
    //const response = await browse._call(`${url}, answer this question, what are backlinks?`);
    //const response = await browse._call(url);
    console.info(`${url} response - `, response);
    return response;
  },
  {
    name: "browse",
    description:
      "Call to browse one page by providing a link to create a detailed summary.",
    schema: z.object({
      url: z.string().describe("The url to browse."),
    }),
  }
);
