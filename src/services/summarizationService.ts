import { LLM_CONFIG } from "../config/llm.js";
import type { IMessage } from "../models/GroupMemory.js";

interface SummarizeParams {
    messagesToSummarize: IMessage[];
    existingSummary: string;
}

interface SummarizeResult {
    newSummary: string;
}

class SummarizationService {
    /**
     * Summarize a batch of messages using LLM
     */
    async summarizeMessages(params: SummarizeParams): Promise<SummarizeResult> {
        const { messagesToSummarize, existingSummary } = params;

        if (messagesToSummarize.length === 0) {
            return { newSummary: existingSummary };
        }

        // Build the conversation text from messages
        const conversationText = this.formatMessagesForSummary(messagesToSummarize);

        // Create the prompt for summarization
        const prompt = this.buildSummarizationPrompt(conversationText, existingSummary);

        try {
            // Call NVIDIA API
            const response = await fetch(`${LLM_CONFIG.baseURL}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
                },
                body: JSON.stringify({
                    model: LLM_CONFIG.model,
                    messages: [
                        {
                            role: 'system',
                            content: 'You are a helpful assistant that creates concise summaries of group chat conversations. Focus on key topics, important facts, user personalities, and maintain context continuity.'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    temperature: LLM_CONFIG.temperature,
                    max_tokens: LLM_CONFIG.maxTokens
                })
            });

            if (!response.ok) {
                throw new Error(`LLM API error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            const newSummary = data.choices?.[0]?.message?.content?.trim() || existingSummary;

            return { newSummary };

        } catch (error) {
            console.error('❌ Summarization error:', error);
            // If summarization fails, return existing summary
            return { newSummary: existingSummary };
        }
    }

    /**
     * Format messages into readable conversation text
     */
    private formatMessagesForSummary(messages: IMessage[]): string {
        return messages
            .map(msg => {
                if (msg.role === 'user' && msg.username) {
                    return `${msg.username}: ${msg.content}`;
                } else if (msg.role === 'assistant') {
                    return `Bot: ${msg.content}`;
                }
                return msg.content;
            })
            .join('\n');
    }

    /**
     * Build the summarization prompt
     */
    private buildSummarizationPrompt(conversationText: string, existingSummary: string): string {
        if (existingSummary) {
            return `Previous conversation summary:
${existingSummary}

New messages to add to the summary:
${conversationText}

Please create an updated summary that:
1. Incorporates the new messages with the previous summary
2. Preserves important facts, user preferences, and context
3. Maintains user personalities and relationships
4. Keeps it concise (2-4 paragraphs max)
5. Focuses on what's relevant for future conversations

Updated summary:`;
        } else {
            return `Conversation to summarize:
${conversationText}

Please create a concise summary that:
1. Captures the main topics discussed
2. Notes important facts or user preferences mentioned
3. Describes user personalities and interaction style
4. Keeps it brief (2-3 paragraphs max)
5. Focuses on what would be helpful context for future conversations

Summary:`;
        }
    }

    /**
     * Estimate token count (rough approximation)
     */
    estimateTokens(messages: IMessage[]): number {
        const totalChars = messages.reduce((sum, msg) => sum + msg.content.length, 0);
        // Rough estimate: ~4 characters per token
        return Math.ceil(totalChars / 4);
    }
}

export const summarizationService = new SummarizationService();