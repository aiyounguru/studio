
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// Khởi tạo thực thể AI duy nhất cho toàn bộ ứng dụng
export const ai = genkit({
  plugins: [
    googleAI({ 
      apiKey: 'AIzaSyDDVAV6MpfgqrJTdVkmUZIOsXGhrMNxrH4' 
    })
  ],
});
