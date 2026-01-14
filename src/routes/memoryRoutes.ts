import { Router, type Request, type Response } from 'express';
import { memoryService } from '../services/memoryService.js';

const router = Router();

/**
 * GET /api/memory/context
 * Get conversation context for a group
 */
router.post('/context', async (req: Request, res: Response) => {
    try {
        const { groupId } = req.body;

        if (!groupId) {
            return res.status(400).json({
                success: false,
                error: 'groupId is required'
            });
        }

        const context = await memoryService.getContext(groupId);

        return res.json({
            success: true,
            data: context
        });

    } catch (error) {
        console.error('❌ Error fetching context:', error);
        return res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

/**
 * POST /api/memory/save
 * Save user message and bot response
 */
router.post('/save', async (req: Request, res: Response) => {
    try {
        const { groupId, userMessage, botResponse } = req.body;

        if (!groupId || !userMessage || !botResponse) {
            return res.status(400).json({
                success: false,
                error: 'groupId, userMessage, and botResponse are required'
            });
        }

        if (!userMessage.username || !userMessage.content) {
            return res.status(400).json({
                success: false,
                error: 'userMessage must have username and content'
            });
        }

        if (!botResponse.content) {
            return res.status(400).json({
                success: false,
                error: 'botResponse must have content'
            });
        }

        await memoryService.saveMessages({
            groupId,
            userMessage: {
                username: userMessage.username,
                content: userMessage.content
            },
            botResponse: {
                content: botResponse.content
            }
        });

        return res.json({
            success: true,
            message: 'Messages saved successfully'
        });

    } catch (error) {
        console.error('❌ Error saving messages:', error);
        return res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

/**
 * POST /api/memory/summarize
 * Manually trigger summarization for a group (for testing/admin)
 */
router.post('/summarize', async (req: Request, res: Response) => {
    try {
        const { groupId } = req.body;

        if (!groupId) {
            return res.status(400).json({
                success: false,
                error: 'groupId is required'
            });
        }

        await memoryService.summarizeGroup(groupId);

        return res.json({
            success: true,
            message: 'Summarization triggered successfully'
        });

    } catch (error) {
        console.error('❌ Error triggering summarization:', error);
        return res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;