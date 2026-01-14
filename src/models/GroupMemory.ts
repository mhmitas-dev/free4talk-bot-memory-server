import mongoose, { Schema, Document } from 'mongoose';

interface IMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    username?: string;
    timestamp: Date;
}

interface IGroupMemory extends Document {
    groupId: string;
    summary: string;
    recentMessages: IMessage[];
    totalMessageCount: number;
    lastSummarizedAt: Date;
    lastActivityAt: Date;
}

const MessageSchema = new Schema<IMessage>({
    role: {
        type: String,
        enum: ['user', 'assistant', 'system'],
        required: true
    },
    content: {
        type: String,
        required: true
    },
    username: {
        type: String,
        required: false
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, { _id: false });

const GroupMemorySchema = new Schema<IGroupMemory>({
    groupId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    summary: {
        type: String,
        default: ''
    },
    recentMessages: {
        type: [MessageSchema],
        default: []
    },
    totalMessageCount: {
        type: Number,
        default: 0
    },
    lastSummarizedAt: {
        type: Date,
        default: null
    },
    lastActivityAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

export const GroupMemory = mongoose.model<IGroupMemory>('GroupMemory', GroupMemorySchema);
export type { IGroupMemory, IMessage };