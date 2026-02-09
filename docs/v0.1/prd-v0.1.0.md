# Askable PRD – Version 0.1.0

**Product:** Askable  
**Version:** 0.1.0  
**Last Updated:** February 9, 2026  
**Owner:** Product / Rlse-mgmt  

---

## 1. Product Goals and Scope (v0.1.0)

**Goals**
- Deliver a production-ready **voice-first website agent** that can be embedded on customer sites via a widget.
- Provide a **dashboard** to manage agents, knowledge sources, and basic settings.
- Implement a **knowledge service** that can index websites/documents and perform high-quality retrieval-augmented generation (RAG).
- Provide a **WebSocket service** and **voice pipeline** to support low-latency, conversational voice experiences.
- Meet baseline **non-functional requirements** for performance, security, and availability suitable for early production customers.

**In-Scope for v0.1.0**
- Askable marketing website with interactive voice demo and waitlist.
- Website chat/voice widget and WS-based voice pipeline.
- Core dashboard flows for agent management and knowledge management.
- Data ingestion, query processing, and response generation agents and workflows.
- Core non-functional requirements (performance, scalability, availability).
- Security, observability, and AI voice capabilities at “must-have” baseline.

**Out of Scope / Future**
- Advanced analytics dashboards and recommendation engines.
- Knowledge graph–based personalization and recommendations.
- Full observability stack and enterprise-grade audit/compliance.

---

## 2. User Journeys (Reference)

| Journey ID | Personas Involved | Use Case | Description | Detailed Steps |
|-----------|-------------------|---------|-------------|----------------|
| UJ-01 | Priya, Alex | Onboarding and First Agent Creation | A new user signs up and is guided through the process of creating their first website agent. | 1. User signs up for an account. <br> 2. An onboarding wizard starts automatically. <br> 3. Step 1: User enters their website URL for crawling. <br> 4. Step 2: User uploads additional knowledge documents (e.g., FAQ PDF). <br> 5. Step 3: User selects an agent type (e.g., "Q&A Agent"). <br> 6. User names the agent and clicks "Create". <br> 7. The system begins indexing the sources and shows a success message. |
| UJ-02 | Alex, Priya | Customizing the Chat Widget | The user customizes the chat widget's appearance and behavior to match their website's branding and user experience goals. | 1. User navigates to the "Settings" page from the dashboard. <br> 2. User selects the "Chat Page Settings" tab. <br> 3. User modifies the theme colors using a color picker. <br> 4. User enables the "Voice Input" toggle. <br> 5. User enables the "Show Follow-up Questions" toggle. <br> 6. User saves the changes and previews the widget. |
| UJ-03 | Priya | Managing Knowledge Sources | The user wants to add, update, or temporarily disable a source of information for their agent. | 1. User navigates to the agent's dashboard. <br> 2. User views the list of "Knowledge Sources". <br> 3. User sees the indexing status ("Ready", "Processing", "Error"). <br> 4. User clicks "Add Source" to add a new URL or document. <br> 5. User uses a toggle to disable an outdated FAQ document without deleting it. |
| UJ-04 | Website Visitor (End-User) | Interacting with the Website Agent | A visitor on the user's website asks the agent a question using voice and gets a helpful response. | 1. Visitor clicks the chat icon on the website. <br> 2. Visitor clicks the microphone icon to enable voice input. <br> 3. Visitor asks, "What is your return policy?". <br> 4. The agent transcribes the audio to text, finds the answer, and responds with text and/or speech. <br> 5. The agent displays follow-up question buttons like "How long do refunds take?". |

---

## 3. Feature Catalogue (v0.1.0)

**Columns:**  
- **Section Name** – Thematic grouping (functional, agents, workflows, NFR, etc.)  
- **Feature ID** – Stable identifier used across docs (e.g., FUNC-01.1).  
- **Priority** – Must Have / Nice to Have / Future.  
- **Feature** – Short name.  
- **Description** – High-level requirement.  
- **Tags** – Keywords for mapping to components and docs.  
- **User Journey IDs** – Related user journeys from section 2.

### 3.1 Functional Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|-------------|-----------|----------|---------|-------------|------|------------------|
| Functional Requirements | FUNC-01 | Must Have | User Account Management |  | core, account | UJ-01 |
|  | FUNC-01.1 | Must Have | User Signup & Login | Users can create an account using email/password or OAuth (Google). | auth | UJ-01 |
|  | FUNC-01.2 | Must Have | Password Reset | Users can reset their password via an email link. | auth |  |
| Functional Requirements | FUNC-02 | Must Have | Onboarding Wizard | A step-by-step guided flow for new users to create their first agent. | onboarding, UX | UJ-01 |
|  | FUNC-02.1 | Must Have | Add Website Source | The first step in the wizard prompts the user to enter one or more website URLs to crawl. | wizard, data-source | UJ-01 |
|  | FUNC-02.2 | Must Have | Add Document Source | The second step allows users to upload initial documents (PDF, DOCX, TXT). | wizard, data-source | UJ-01 |
|  | FUNC-02.3 | Must Have | Agent Creation | The final step prompts the user to name their agent and select a basic type (e.g., "Q&A Agent"). | wizard, agent-creation | UJ-01 |
| Functional Requirements | FUNC-03 | Must Have | Dashboard | The main landing page after login, showing a list of created agents and their status. | dashboard, core | UJ-03 |
|  | FUNC-03.1 | Must Have | Agent List | Displays all agents created by the user, with their name and basic status. | dashboard |  |
|  | FUNC-03.2 | Must Have | Knowledge Source Management | A view to see all knowledge sources linked to an agent (URLs, files). | data-source, management | UJ-03 |
|  | FUNC-03.3 | Must Have | Indexing Status | For each knowledge source, display its current status: Processing, Ready, or Error. | data-source, status | UJ-03 |
|  | FUNC-03.4 | Must Have | Enable/Disable Source | Allow users to toggle a knowledge source on or off without deleting it. | data-source, management | UJ-03 |
| Functional Requirements | FUNC-04 | Must Have | Agent Settings | A dedicated section for configuring the agent's behavior and appearance. | settings, customization | UJ-02 |
|  | FUNC-04.1 | Nice to Have | Model Settings | Allow users to choose between different models (e.g., optimized for speed vs. quality). Default to a balanced option. | llm, configuration |  |
|  | FUNC-04.2 | Must Have | Chat Page Settings | A sub-section for customizing the end-user chat widget. | chat, UX | UJ-02 |
|  | FUNC-04.3 | Must Have | Enable/Disable Voice | A toggle to turn the speech-to-text and text-to-speech functionality on or off for the chat widget. | voice, accessibility | UJ-02 |
|  | FUNC-04.4 | Must Have | Show/Hide Follow-up Questions | A toggle to control the visibility of AI-generated follow-up questions after a response. | chat, engagement | UJ-02 |
|  | FUNC-04.5 | Nice to Have | Show/Hide Video Snippets | A toggle to enable or disable the display of relevant video snippets/cards in the response. | chat, rich-media |  |
|  | FUNC-04.6 | Must Have | Theme Customization | Allow users to set primary/secondary colors for the chat widget to match their site. | branding, css | UJ-02 |
|  | FUNC-04.7 | Nice to Have | Custom CSS | Provide a text area for advanced users to add their own CSS for finer control. | branding, css |  |
| Functional Requirements | FUNC-05 | Must Have | Chat Page / Widget | The front-end component that gets embedded on the user's website. | chat, end-user | UJ-04 |
|  | FUNC-05.1 | Must Have | Text Input Interface | A standard chat input box for users to type their questions. | chat, interface | UJ-04 |
|  | FUNC-05.2 | Must Have | Voice Input Interface | A microphone button that initiates speech-to-text for asking questions via voice. | chat, voice | UJ-04 |
|  | FUNC-05.3 | Must Have | Q&A Style Responses | The agent provides direct answers to questions based on the knowledge sources. | RAG, chat | UJ-04 |
|  | FUNC-05.4 | Must Have | Follow-up Questions Display | Display 2–3 contextually relevant, auto-generated follow-up questions after a response. | engagement, chat | UJ-04 |
|  | FUNC-05.5 | Nice to Have | Video Snippets & Cards | If relevant video content is found, display it as a card with a thumbnail, title, and link. | rich-media, chat |  |

---

### 3.2 Agentic AI Agents

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|-------------|-----------|----------|---------|-------------|------|------------------|
| Agentic AI Agents | AGENT-01 | Must Have | Data Ingestion Agent | An autonomous agent responsible for fetching and parsing content from various sources. | agent, data-pipeline | UJ-01, UJ-03 |
|  | AGENT-01.1 | Must Have | Web Crawler | Crawls provided website URLs, extracts main text content, and follows links up to a specified depth. | crawler, data-source | UJ-01 |
|  | AGENT-01.2 | Must Have | Document Parser | Parses text and metadata from uploaded files (PDF, DOCX, TXT). | parser, data-source | UJ-01 |
|  | AGENT-01.3 | Must Have | Content Chunker | Intelligently splits large documents and web pages into smaller, semantically related chunks for embedding. | chunking, nlp |  |
| Agentic AI Agents | AGENT-02 | Must Have | Query Processing Agent | An agent that analyzes and enhances the user's query before retrieval. | agent, query, nlp | UJ-04 |
|  | AGENT-02.1 | Must Have | Query Reformulation | Rewrites user queries for clarity and better retrieval accuracy (e.g., expanding acronyms). | llm, search | UJ-04 |
|  | AGENT-02.2 | Future | Intent Recognition | Classifies the user's intent (e.g., question, greeting, command) to tailor the response strategy. | intent, nlu |  |
| Agentic AI Agents | AGENT-03 | Must Have | Response Generation Agent | The core RAG agent that retrieves context and synthesizes the final answer. | agent, RAG, llm | UJ-04 |
|  | AGENT-03.1 | Must Have | Retrieval | Searches the vector index to find the most relevant context chunks based on the processed query. | retrieval, vector-db | UJ-04 |
|  | AGENT-03.2 | Must Have | Synthesis | Generates a coherent, natural language answer by combining the user's query with the retrieved context, using an LLM. | generation, llm | UJ-04 |
|  | AGENT-03.3 | Must Have | Follow-up Question Generation | Generates relevant next-step questions based on the conversation history and retrieved context. | generation, llm | UJ-04 |

---

### 3.3 Agentic AI Workflows

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|-------------|-----------|----------|---------|-------------|------|------------------|
| Agentic AI Workflows | WF-01 | Must Have | Knowledge Source Indexing Workflow | The end-to-end automated process of ingesting and indexing a new data source. | workflow, data-pipeline | UJ-01, UJ-03 |
|  | WF-01.1 | Must Have | Workflow Steps | 1. Trigger: User adds a new source. <br> 2. Ingestion: Data Ingestion Agent crawls/parses the source. <br> 3. Chunking: Content is broken into chunks. <br> 4. Embedding: Chunks are converted to vector embeddings. <br> 5. Storage: Embeddings are stored in a vector DB. <br> 6. Status Update: System updates source status to "Ready". | automation, rag | UJ-01, UJ-03 |
|  | WF-01.2 | Nice to Have | Automated Re-indexing Cron Job | A scheduled job that periodically checks websites (e.g., blogs, news sections) for new content and triggers the indexing workflow. | cron, automation | UJ-03 |
| Agentic AI Workflows | WF-02 | Must Have | Q&A Response Workflow | The real-time process of generating a response to a user's query. | workflow, chat, RAG | UJ-04 |
|  | WF-02.1 | Must Have | Workflow Steps | 1. Input: User submits a query (text/voice). <br> 2. Processing: Query Processing Agent refines the query. <br> 3. Retrieval: Response Generation Agent fetches relevant context from the vector DB. <br> 4. Synthesis: Response Generation Agent generates the answer and follow-up questions using an LLM. <br> 5. Output: The formatted response is sent to the chat interface. | automation, real-time | UJ-04 |

---

### 3.4 Non-Functional Requirements (Performance, Scalability, Availability)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|-------------|-----------|----------|---------|-------------|------|------------------|
| Non-Functional Requirements | NFR-01 | Must Have | Performance | The system must be responsive and fast. | performance, nfr | UJ-04 |
|  | NFR-01.1 | Must Have | P95 Response Time | The end-to-end response time for a chat query (from user send to agent reply) should be under 3 seconds. | latency, chat | UJ-04 |
|  | NFR-01.2 | Must Have | Indexing Time | Indexing a 50-page website should complete in under 10 minutes. | data-pipeline, speed | UJ-01 |
| Non-Functional Requirements | NFR-02 | Must Have | Scalability | The platform must handle growth in users and data. | scalability, nfr |  |
|  | NFR-02.1 | Must Have | Concurrent Users | The system should support up to 100 concurrent chat sessions per agent without degradation. | concurrency, load |  |
|  | NFR-02.2 | Must Have | Vector DB Scalability | The vector database solution must be scalable to handle millions of vectors per user. | database, infra |  |
| Non-Functional Requirements | NFR-03 | Must Have | Availability | The service must be reliable and highly available. | availability, nfr |  |
|  | NFR-03.1 | Must Have | Uptime | The chat widget API and app dashboard should maintain 99.9% uptime. | sla, reliability |  |

---

### 3.5 Other AI Requirements (Voice)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|-------------|-----------|----------|---------|-------------|------|------------------|
| Other AI Requirements | AI-01 | Must Have | Speech-to-Text | Use a reliable third-party service (e.g., Whisper API, Google Speech-to-Text) for transcribing voice input. | voice, api | UJ-04 |
|  | AI-02 | Must Have | Text-to-Speech | Use a reliable third-party service (e.g., ElevenLabs, Google Text-to-Speech) for converting agent responses to natural-sounding audio. | voice, api | UJ-04 |

---

### 3.6 Security Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|-------------|-----------|----------|---------|-------------|------|------------------|
| Security Requirements | SEC-01 | Must Have | Data Isolation | Each user's data (knowledge sources, vector indexes) must be strictly isolated and inaccessible to other users. | security, multi-tenancy |  |
|  | SEC-02 | Must Have | API Key Management | Securely generate and manage API keys for embedding the chat widget on user websites. | security, api |  |

---

### 3.7 Observability Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|-------------|-----------|----------|---------|-------------|------|------------------|
| Observability Requirements | OBS-01 | Nice to Have | Basic Logging | Log critical errors and system events for debugging purposes. | logging, monitoring |  |

---

### 3.8 Future Items / Roadmap (Beyond v0.1.0)

> These items are explicitly **out of scope** for v0.1.0 but are part of the forward-looking roadmap.

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|-------------|-----------|----------|---------|-------------|------|------------------|
| Future Items/Roadmap | FUT-01 | Future | Knowledge Graph | Automatically build a knowledge graph from ingested sources to understand entities and relationships for more advanced Q&A. | kg, recommendation |  |
|  | FUT-02 | Future | User Personalization | Use conversation history and knowledge graphs to provide personalized responses to repeat website visitors. | personalization, kg |  |
|  | FUT-03 | Future | Recommendation Engine | Recommend relevant products, articles, or videos based on the user's conversation. | recommendation |  |
|  | FUT-04 | Future | Analytics Dashboard | Provide users with insights into what their customers are asking, common unanswered questions, and overall engagement metrics. | analytics, data | UJ-05 |

---

## 4. Functional Area Mapping (v0.1.0)

This section groups the above features by major Askable functional areas.

### 4.1 Askable Website (Messaging, Content, UX)

- Primary features: `FUNC-05`, `FUNC-05.1`–`FUNC-05.5`, `NFR-01`, `NFR-03.1`
- Related journeys: `UJ-04`

### 4.2 Askable Dashboard

- Primary features: `FUNC-01`, `FUNC-01.1`, `FUNC-01.2`, `FUNC-03`–`FUNC-03.4`, `FUNC-04`–`FUNC-04.7`
- Related journeys: `UJ-01`, `UJ-02`, `UJ-03`

### 4.3 Widget (Chat + Voice)

- Primary features: `FUNC-04.2`–`FUNC-04.6`, `FUNC-05`–`FUNC-05.5`, `AI-01`, `AI-02`
- Related journeys: `UJ-02`, `UJ-04`

### 4.4 WS Service (WebSocket + Voice Pipeline)

- Primary features: `AI-01`, `AI-02`, `NFR-01`, `NFR-02`, `NFR-03`, `SEC-02`
- Backend implementation details are captured in `Askable.md` and `askable-ws-server.md`.

### 4.5 Knowledge Service

- Primary features: `AGENT-01` and children, `WF-01` and children, `NFR-02.2`
- Related journeys: `UJ-01`, `UJ-03`, `UJ-04`

### 4.6 Workflows

- Primary features: `WF-01`, `WF-01.1`, `WF-01.2`, `WF-02`, `WF-02.1`

### 4.7 Performance Requirements

- Primary features: `NFR-01`, `NFR-01.1`, `NFR-01.2`, `NFR-02`, `NFR-02.1`, `NFR-02.2`, `NFR-03`, `NFR-03.1`

### 4.8 Security, Observability, and Future

- Security: `SEC-01`, `SEC-02`
- Observability: `OBS-01`
- Future / Roadmap: `FUT-01`–`FUT-04`

---

## 5. Acceptance Criteria (High-Level)

- **Website & Widget**
  - Visitors can interact with the chat/voice widget on the website and receive accurate, timely responses.
  - Follow-up questions are displayed for at least 80% of successful responses.

- **Dashboard**
  - Users can sign up, log in, reset passwords, create at least one agent, and manage knowledge sources without manual intervention.

- **Knowledge Service**
  - New website or document sources appear in the dashboard and reach “Ready” state after indexing.
  - Search and Q&A responses use indexed content with acceptable latency (P95 < 3s).

- **WS Service & Voice**
  - Voice queries are transcribed and answered end-to-end within the P95 performance target.

- **Non-Functional**
  - Platform can handle at least 100 concurrent chat sessions per agent without major degradation.
  - Uptime for widget API and dashboard meets or exceeds 99.9% during the evaluation window.

