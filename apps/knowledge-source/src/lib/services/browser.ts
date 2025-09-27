/* eslint-disable @typescript-eslint/ban-ts-comment, prefer-rest-params */
/*
 * from langchain github
 * The MIT License
 * 
 * Copyright (c) 2024 LangChain
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
**/
import type { BaseLanguageModelInterface } from "@langchain/core/language_models/base";
import { Document } from "@langchain/core/documents";
import type { EmbeddingsInterface } from "@langchain/core/embeddings";
import axiosMod, { AxiosRequestConfig, AxiosStatic } from "axios";
import * as cheerio from "cheerio";
import {
  CallbackManager,
  CallbackManagerForToolRun,
} from "@langchain/core/callbacks/manager";
import { isNode } from "@langchain/core/utils/env";
import { Tool, ToolParams } from "@langchain/core/tools";
import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";
import {
  RecursiveCharacterTextSplitter,
  TextSplitter,
} from "../text_splitter";
import { MemoryVectorStore } from "../vectorstores/memory";
import fetchAdapter from "../util/axios-fetch-adapter";
import { formatDocumentsAsString } from "../util/document";

export const parseInputs = (inputs: string): [string, string] => {
  const [baseUrl, task] = inputs.split(",").map((input) => {
    let t = input.trim();
    t = t.startsWith('"') ? t.slice(1) : t;
    t = t.endsWith('"') ? t.slice(0, -1) : t;
    // it likes to put / at the end of urls, wont matter for task
    t = t.endsWith("/") ? t.slice(0, -1) : t;
    return t.trim();
  });

  return [baseUrl, task];
};

// Build text by traversing nodes in-order to preserve inline structure
// Cheerio v1 does not export Element type; use a broadly compatible type
function nodeToText($: cheerio.CheerioAPI, el: any, baseUrl: string): string {
  // Text node
  if (el.type === 'text') {
    return (el.data || '').replace(/\s+/g, ' ');
  }

  const tag = (el.tagName || '').toLowerCase();

  // Anchor: render as markdown link, preserving inner text order
  if (tag === 'a') {
    let href = $(el).attr('href') || '';
    if (href && !href.startsWith('http')) {
      try { href = new URL(href, baseUrl).toString(); } catch { /* noop */ }
    }
    // Collect inner text
    const inner = $(el).contents().toArray().map((c) => nodeToText($, c as any, baseUrl)).join('').trim();
    const imgAlt = $(el).find('img[alt]').attr('alt')?.trim();
    const label = [inner, imgAlt].filter(Boolean).join(' ').trim();
    return label ? (href ? ` [${label}](${href})` : ` ${label}`) : '';
  }

  // Block elements: add spaces/newlines around
  const isBlock = ['p','div','section','article','header','footer','li','ul','ol','h1','h2','h3','h4','h5','h6'].includes(tag);
  const before = isBlock ? ' ' : '';
  const after = isBlock ? ' ' : '';

  const childrenText = $(el).contents().toArray().map((c) => nodeToText($, c as any, baseUrl)).join('');
  return `${before}${childrenText}${after}`;
}

// Legacy parser (v1): clone + strip children per element
export const getTextV1 = (
  html: string,
  baseUrl: string,
  summary: boolean
): string => {
  const $ = cheerio.load(html, { scriptingEnabled: true });

  let text = "";
  const rootElement = summary ? "body " : "*";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  $(`${rootElement}:not(style):not(script):not(svg)`).each((_i, elem: any) => {
    // remove child text to avoid duplication
    let content = $(elem).clone().children().remove().end().text().trim();
    const $el = $(elem);

    let href = $el.attr("href");
    if ($el.prop("tagName")?.toLowerCase() === "a" && href) {
      if (!href.startsWith("http")) {
        try {
          href = new URL(href, baseUrl).toString();
        } catch {
          href = "";
        }
      }

      const imgAlt = $el.find("img[alt]").attr("alt")?.trim();
      if (imgAlt) {
        content += ` ${imgAlt}`;
      }

      text += ` [${content}](${href})`;
    } else if (content !== "") {
      text += ` ${content}`;
    }
  });

  return text.trim().replace(/\n+/g, " ");
};

export const getTextV2 = (
  html: string,
  baseUrl: string,
  summary: boolean
): string => {
  // scriptingEnabled so noscript elements are parsed
  const $ = cheerio.load(html, { scriptingEnabled: true });

  let text = "";

  // Only get the body if it's a summary, skip style/script/svg
  const rootSelector = summary ? 'body' : 'html';
  const root = $(rootSelector);

  // Traverse meaningful elements to preserve order
  root.find('*:not(style):not(script):not(svg)').each((_i, elem) => {
    const t = nodeToText($, elem as any, baseUrl).trim();
    if (t) text += ` ${t}`;
  });

  return text.replace(/\s+/g, ' ').trim();
};

// Default to v2 behavior for current callers
export const getText = getTextV2;

const getHtml = async (
  baseUrl: string,
  h: Headers,
  config: AxiosRequestConfig
) => {
  const axios = (
    "default" in axiosMod ? axiosMod.default : axiosMod
  ) as AxiosStatic;

  const domain = new URL(baseUrl).hostname;

  const headers = { ...h };
  // these appear to be positional, which means they have to exist in the headers passed in
  headers.Host = domain;
  headers["Alt-Used"] = domain;

  let htmlResponse;
  try {
    htmlResponse = await axios.get(baseUrl, {
      ...config,
      headers,
    });
  } catch (e) {
    if (axios.isAxiosError(e) && e.response && e.response.status) {
      throw new Error(`http response ${e.response.status}`);
    }
    throw e;
  }

  const allowedContentTypes = [
    "text/html",
    "application/json",
    "application/xml",
    "application/javascript",
    "text/plain",
  ];

  const contentType = htmlResponse.headers["content-type"];
  const contentTypeArray = contentType.split(";");
  if (
    contentTypeArray[0] &&
    !allowedContentTypes.includes(contentTypeArray[0])
  ) {
    throw new Error("returned page was not utf8");
  }
  return htmlResponse.data;
};

const DEFAULT_HEADERS = {
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Encoding": "gzip, deflate, br, zstd",
  "Accept-Language": "en-US,en;q=0.5",
  "Alt-Used": "LEAVE-THIS-KEY-SET-BY-TOOL",
  Connection: "keep-alive",
  Host: "LEAVE-THIS-KEY-SET-BY-TOOL",
  Referer: "https://www.google.com/",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "cross-site",
  "Upgrade-Insecure-Requests": "1",
  "User-Agent":
    "GenticBot/1.0 (+https://www.gentic.in/bot) Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
  "sec-ch-ua": '"Chromium";v="129", "Google Chrome";v="129", "Not=A?Brand";v="24"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Headers = Record<string, any>;

/**
 * Defines the arguments that can be passed to the WebBrowser constructor.
 * It extends the ToolParams interface and includes properties for a
 * language model, embeddings, HTTP headers, an Axios configuration, a
 * callback manager, and a text splitter.
 */
export interface WebBrowserArgs extends ToolParams {
  model: BaseLanguageModelInterface;

  embeddings: EmbeddingsInterface;

  headers?: Headers;

  axiosConfig?: Omit<AxiosRequestConfig, "url">;

  /** @deprecated */
  callbackManager?: CallbackManager;

  textSplitter?: TextSplitter;
}

/**
 * A class designed to interact with web pages, either to extract
 * information from them or to summarize their content. It uses the axios
 * library to send HTTP requests and the cheerio library to parse the
 * returned HTML.
 * @example
 * ```typescript
 * const browser = new WebBrowser({
 *   model: new ChatOpenAI({ temperature: 0 }),
 *   embeddings: new OpenAIEmbeddings({}),
 * });
 * Arguments: "url, task?, question?"
 * const result = await browser.invoke("https:exampleurl.com");
 * const result = await browser.invoke("https:exampleurl.com, write an article");
 * const result = await browser.invoke("https:exampleurl.com, answer this question, some question");
 * ```
 */
export class WebBrowser extends Tool {
  static lc_name() {
		//@ts-ignore
    return "WebBrowser";
  }

  get lc_namespace() {
		//@ts-ignore
    return [...super.lc_namespace, "webbrowser"];
  }

  private model: BaseLanguageModelInterface;

  private embeddings: EmbeddingsInterface;

  private headers: Headers;

  private axiosConfig: Omit<AxiosRequestConfig, "url">;

  private textSplitter: TextSplitter;

  constructor({
    model,
    headers,
    embeddings,
    axiosConfig,
    textSplitter,
  }: WebBrowserArgs) {
		//@ts-ignore
    super(...arguments);

    this.model = model;
    this.embeddings = embeddings;
    this.headers = headers ?? DEFAULT_HEADERS;
    this.axiosConfig = {
      withCredentials: true,
      adapter: isNode() ? undefined : fetchAdapter,
      ...axiosConfig,
    };
    this.textSplitter =
      textSplitter ??
      new RecursiveCharacterTextSplitter({
        chunkSize: 2000,
        chunkOverlap: 200,
      });
  }

  /** @ignore */
  async _call(inputs: string, runManager?: CallbackManagerForToolRun) {
		console.log('browsing url');
    const [baseUrl, task] = parseInputs(inputs);
    const doSummary = !task;

    let text;
    try {
			console.log(`performing task: ${baseUrl} ${task}`);
      const html = await getHtml(baseUrl, this.headers, this.axiosConfig);
      text = getText(html, baseUrl, doSummary);
    } catch (e) {
      if (e) {
        return e.toString();
      }
      return "There was a problem connecting to the site";
    }

    const texts = await this.textSplitter.splitText(text);
    console.log(texts)
    let context: string | undefined;

		console.log('performing task: ', task);
    // if we want a summary grab first 4
    if (doSummary) {
      context = texts.slice(0, 4).join("\n");
    }
    // search term well embed and grab top 4
    else {
			console.log('performing task: ', task);
      const docs = texts.map(
        (pageContent) =>
          new Document({
            pageContent,
            metadata: [],
          })
      );

      const vectorStore = await MemoryVectorStore.fromDocuments(
        docs,
        this.embeddings
      );
      const results = await vectorStore.similaritySearch(
        task,
        4,
        undefined,
        runManager?.getChild("vectorstore")
      );
      context = formatDocumentsAsString(results);
    }

		const ctx = texts;
		const performTask = doSummary ? "a summary" : `${task}`;
    const input = `Text:${ctx}\n\n Task:${performTask} from the above text, also provide up to 5 markdown links from within that would be of interest (always including URL and text). Links should be provided, if present, in markdown syntax as a list under the heading "Relevant Links:".`;

    const chain = RunnableSequence.from([this.model, new StringOutputParser()]);
    return chain.invoke(input, runManager?.getChild());
  }

  name = "web-browser";

  description = `useful for when you need to find something on or summarize a webpage or write an article based on the contents from the webpage. input should be a comma separated list of "ONE valid http URL including protocol","optional task to perform", "optional question or search query" or just the URL for a summary".`;
}
