import { api } from './api';
import type { GeneratedCard } from '../types';

export async function generateCards(topic: string): Promise<GeneratedCard[]> {
    try {
        return await api.generateCards(topic);
    } catch (error) {
        console.error("AI Generation Failed:", error);
        throw error;
    }
}
