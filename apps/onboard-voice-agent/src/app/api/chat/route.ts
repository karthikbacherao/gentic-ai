import type { NextRequest } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { loadKnowledgeBase, searchKnowledge, formatEpisodeForContext } from '@repo/lib/utils/knowledgeParser';

export const maxDuration = 30;

function extractPromptFromMessages(messages: any[]): string | null {
	if (!Array.isArray(messages)) return null;
	for (let i = messages.length - 1; i >= 0; i -= 1) {
		const m = messages[i];
		if (m?.role === 'user') {
			if (typeof m.content === 'string') return m.content as string;
			if (Array.isArray(m.content)) {
				const textPart = m.content.find((p: any) => p?.type === 'text' && typeof p.text === 'string');
				if (textPart) return textPart.text as string;
			}
		}
	}
	return null;
}

export async function POST(req: NextRequest) {
	const body = await req.json().catch(() => ({}));
	const userPrompt: string | undefined = body?.prompt || extractPromptFromMessages(body?.messages) || 'Write a vegetarian lasagna recipe for 4 people.';

	if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
		// Load knowledge base for demo response
		const knowledgeBase = await loadKnowledgeBase();
		const relevantEpisodes = searchKnowledge(userPrompt, knowledgeBase);
		
		let demoResponse = 'Demo: Set GOOGLE_GENERATIVE_AI_API_KEY to get real Gemini responses.\n\n';
		
		if (relevantEpisodes.length > 0) {
			demoResponse += `Based on the ContraMinds Podcast knowledge base, I found ${relevantEpisodes.length} relevant episodes:\n\n`;
			relevantEpisodes.slice(0, 3).forEach((episode, index) => {
				demoResponse += `${index + 1}. Episode #${episode.episodeNumber}: ${episode.title}\n`;
				if (episode.keyInsights && episode.keyInsights.length > 0) {
					demoResponse += `   Key Insights: ${episode.keyInsights.slice(0, 2).join('; ')}\n`;
				}
				demoResponse += '\n';
			});
		}
		
		return new Response(JSON.stringify({ text: demoResponse }), { headers: { 'content-type': 'application/json' } });
	}

	try {
		// Load knowledge base
		const knowledgeBase = await loadKnowledgeBase();
		
		// Search for relevant episodes
		const relevantEpisodes = searchKnowledge(userPrompt, knowledgeBase);
		
		// Create context from relevant episodes
		let context = '';
		if (relevantEpisodes.length > 0) {
			context = `\n\nBased on the ContraMinds Podcast knowledge base, here are relevant insights:\n\n`;
			context += relevantEpisodes.slice(0, 3).map(formatEpisodeForContext).join('\n---\n');
			context += `\n\nPlease use this information to provide factual, detailed answers. If the question is about topics covered in these episodes, reference specific insights, quotes, or timestamps when relevant.`;
		}

		const enhancedPrompt = `You are an AI assistant with access to the ContraMinds Podcast knowledge base. This podcast features conversations with successful professionals, entrepreneurs, and leaders about personal growth, professional excellence, marketing, and business strategies.

${context}

User Question: ${userPrompt}

Please provide a helpful, detailed response. If the question relates to topics covered in the podcast episodes, reference specific insights, quotes, or examples from the relevant episodes. Be factual and cite specific episodes when appropriate.`;

		const client = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY! });
		const res = await client.models.generateContent({
			model: 'gemini-2.5-pro-preview-03-25',
			contents: enhancedPrompt!
		});
		const text = (res as any)?.outputText
			|| (res as any)?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).filter(Boolean).join('\n')
			|| '';
		return new Response(JSON.stringify({ text }), { headers: { 'content-type': 'application/json' } });
	} catch (err: any) {
		const message = err?.message || 'Gemini request failed';
		const code = err?.code || err?.status || 500;
		return new Response(JSON.stringify({ error: message }), { status: Number(code) || 500, headers: { 'content-type': 'application/json' } });
	}
}


