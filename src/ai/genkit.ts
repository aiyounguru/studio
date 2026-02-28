
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

// Khởi tạo plugin với API Key của bạn
const googleAIPlugin = googleAI({ 
  apiKey: 'AIzaSyDDVAV6MpfgqrJTdVkmUZIOsXGhrMNxrH4' 
});

export const ai = genkit({
  plugins: [googleAIPlugin],
});

// Xuất mô hình cụ thể để dùng chung cho toàn bộ app, tránh lỗi khởi tạo lại
export const classroomModel = googleAIPlugin.model('gemini-1.5-flash');
