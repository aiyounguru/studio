
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

// Khởi tạo plugin riêng để có thể tham chiếu mô hình chính xác
export const googleAIPlugin = googleAI({ 
  apiKey: 'AIzaSyDDVAV6MpfgqrJTdVkmUZIOsXGhrMNxrH4' 
});

export const ai = genkit({
  plugins: [googleAIPlugin],
});
