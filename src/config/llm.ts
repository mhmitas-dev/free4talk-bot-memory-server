export const LLM_CONFIG = {
    model: 'meta/llama-4-scout-17b-16e-instruct',
    baseURL: 'https://integrate.api.nvidia.com/v1',
    apiKey: process.env.NVIDIA_API_KEY || '',
    temperature: 0.3,
    maxTokens: 1000
};