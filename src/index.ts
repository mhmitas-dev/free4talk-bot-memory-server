import express, { type Express } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './config/db.js';
import { welcomeHTML } from './draft/welcome-html.js';
import Message from './models/Message.js';
import memoryRoutes from './routes/memoryRoutes.js';

// Load env vars
dotenv.config();

// Connect to Database
await connectDB();

const app: Express = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());


// CORS Configuration
const corsOptions = {
    origin: function (origin: any, callback: any) {
        // Allowing 'undefined' handles non-browser requests (like Postman)
        // Returning true for any origin allows all, including chrome-extension://
        callback(null, true);
    },
    credentials: true
};
app.use(cors(corsOptions));


app.use('/api/memory', memoryRoutes);

app.get("/", (req, res) => {
    res.send(welcomeHTML);
});


// ====================== Start Server ======================
// GET conversation history
app.get('/conversations/:groupId', async (req, res) => {
    try {
        const { groupId } = req.params;
        const limit = parseInt(req.query.limit as string) || 20; // why there is ts error

        const messages = await Message.find({ groupId })
            .sort({ timestamp: -1 })
            .limit(limit)
            .lean();

        // Reverse to get chronological order
        const chronological = messages.reverse();

        res.json(chronological);
    } catch (error) {
        console.error('Error fetching conversation:', error);
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
});

// POST save message
app.post('/conversations/:groupId/messages', async (req, res) => {
    try {
        const { groupId } = req.params;
        const { role, username, content } = req.body;

        const message = await Message.create({
            groupId,
            role,
            username,
            content
        });

        res.json({ success: true, message });
    } catch (error) {
        console.error('Error saving message:', error);
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
});

// DELETE conversation (when bot leaves room)
app.delete('/conversations/:groupId', async (req, res) => {
    try {
        const { groupId } = req.params;
        await Message.deleteMany({ groupId });
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting conversation:', error);
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
});


app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});