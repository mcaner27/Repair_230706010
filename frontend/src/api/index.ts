import { httpApi } from '@/api/client';
import { mockApi } from '@/api/mockServer';

export const IS_MOCK_MODE = String(import.meta.env.VITE_USE_MOCK ?? 'false').toLowerCase() === 'true';

export const api = IS_MOCK_MODE ? mockApi : httpApi;
