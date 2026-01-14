import { GroupMemory, type IMessage } from "../models/GroupMemory.js";
import { summarizationService } from "./summarizationService.js";

interface SaveMessageParams {
    groupId: string;
    userMessage: {
        username: string;
        content: string;
    };
    botResponse: {
        content: string;
    };
}

interface ContextResponse {
    summary: string;
    recentMessages: IMessage[];
    totalMessageCount: number;
}

class MemoryService {
    private readonly MAX_RECENT_MESSAGES = 50;
    private readonly SUMMARIZATION_TRIGGER = 50;

    /**
     * Get conversation context for a group
     */
    async getContext(groupId: string): Promise<ContextResponse> {
        let groupMemory = await GroupMemory.findOne({ groupId });

        // If group doesn't exist, create it
        if (!groupMemory) {
            groupMemory = await GroupMemory.create({
                groupId,
                summary: '',
                recentMessages: [],
                totalMessageCount: 0,
                lastActivityAt: new Date()
            });
        }

        return {
            summary: groupMemory.summary,
            recentMessages: groupMemory.recentMessages,
            totalMessageCount: groupMemory.totalMessageCount
        };
    }

    /**
     * Save new messages and trigger summarization if needed
     */
    async saveMessages(params: SaveMessageParams): Promise<void> {
        const { groupId, userMessage, botResponse } = params;

        let groupMemory = await GroupMemory.findOne({ groupId });

        if (!groupMemory) {
            groupMemory = await GroupMemory.create({
                groupId,
                summary: '',
                recentMessages: [],
                totalMessageCount: 0
            });
        }

        // Add user message
        groupMemory.recentMessages.push({
            role: 'user',
            content: userMessage.content,
            username: userMessage.username,
            timestamp: new Date()
        });

        // Add bot response
        groupMemory.recentMessages.push({
            role: 'assistant',
            content: botResponse.content,
            timestamp: new Date()
        });

        groupMemory.totalMessageCount += 2;
        groupMemory.lastActivityAt = new Date();

        // Check if summarization is needed
        if (groupMemory.recentMessages.length >= this.SUMMARIZATION_TRIGGER) {
            await this.triggerSummarization(groupMemory);
        }

        await groupMemory.save();
    }

    /**
     * Trigger summarization (placeholder for now)
     */
    private async triggerSummarization(groupMemory: any): Promise<void> {
        const messagesToKeep = 30;
        const messagesToSummarize = groupMemory.recentMessages.slice(0, -messagesToKeep);

        if (messagesToSummarize.length === 0) {
            return;
        }

        console.log(`📝 Summarizing ${messagesToSummarize.length} messages for group ${groupMemory.groupId}`);

        // Call LLM to create summary
        const { newSummary } = await summarizationService.summarizeMessages({
            messagesToSummarize,
            existingSummary: groupMemory.summary
        });

        // Update the group memory
        groupMemory.summary = newSummary;
        groupMemory.recentMessages = groupMemory.recentMessages.slice(-messagesToKeep);
        groupMemory.lastSummarizedAt = new Date();

        console.log(`✅ Summarization complete. Kept ${messagesToKeep} recent messages.`);
    }

    /**
     * Manually trigger summarization for a group (for testing/admin)
     */
    async summarizeGroup(groupId: string): Promise<void> {
        const groupMemory = await GroupMemory.findOne({ groupId });

        if (!groupMemory) {
            throw new Error(`Group ${groupId} not found`);
        }

        await this.triggerSummarization(groupMemory);
        await groupMemory.save();
    }
}

export const memoryService = new MemoryService();