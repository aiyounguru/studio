
'use server';
/**
 * @fileOverview AI suggestions flow focused on specific goals like Learning, Rest, or Lighting.
 */

import { ai, googleAIPlugin } from '@/ai/genkit';
import { z } from 'genkit';

const AILayoutImprovementSuggestionsInputSchema = z.object({
  drawnLayoutDescription: z.string(),
  goal: z.enum(['LEARNING', 'REST', 'LIGHTING']).describe('Mục tiêu cụ thể cho việc gợi ý bố trí.'),
});

export type AILayoutImprovementSuggestionsInput = z.infer<
  typeof AILayoutImprovementSuggestionsInputSchema
>;

const AILayoutImprovementSuggestionsOutputSchema = z.object({
  suggestions: z.array(
    z.object({
      title: z.string().describe('Tiêu đề của gợi ý.'),
      description: z.string().describe('Mô tả chi tiết cách thay đổi.'),
      reason: z.string().describe('Lý do tại sao thay đổi này có lợi cho mục tiêu đã chọn.'),
    })
  ).describe('Danh sách các gợi ý cải thiện cụ thể.'),
});

export type AILayoutImprovementSuggestionsOutput = z.infer<
  typeof AILayoutImprovementSuggestionsOutputSchema
>;

export async function aiLayoutImprovementSuggestions(
  input: AILayoutImprovementSuggestionsInput
): Promise<AILayoutImprovementSuggestionsOutput> {
  return aiLayoutImprovementSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiLayoutImprovementSuggestionsPrompt',
  // Sử dụng tham chiếu mô hình trực tiếp từ plugin để tránh lỗi 404
  model: googleAIPlugin.model('gemini-1.5-flash'),
  input: { schema: AILayoutImprovementSuggestionsInputSchema },
  output: { schema: AILayoutImprovementSuggestionsOutputSchema },
  config: {
    safetySettings: [
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
    ]
  },
  prompt: `Bạn là chuyên gia tư vấn thiết kế không gian học tập hiện đại. 
Dựa trên bản vẽ hiện tại, hãy đưa ra các gợi ý bố trí lại hoặc điều chỉnh đồ vật để tối ưu tuyệt đối cho mục tiêu: {{goal}}.

- Nếu goal là LEARNING: Tập trung vào sự tập trung, vị trí bảng, bàn ghế để học sinh dễ quan sát giáo viên và thảo luận nhóm.
- Nếu goal là REST: Tập trung vào sự thoải mái, tạo không gian mở thư giãn, tránh xa các luồng di chuyển chính hoặc cửa ra vào ồn ào.
- Nếu goal là LIGHTING: Tập trung vào vị trí cửa sổ so với bàn học để tận dụng tối đa ánh sáng tự nhiên từ bên trái học sinh và tránh chói mắt.

Thông tin bản vẽ hiện tại (đơn vị ô lưới 40px):
{{{drawnLayoutDescription}}}

Hãy đưa ra đúng 3 gợi ý cực kỳ cụ thể, thiết thực và mang tính chuyên môn cao.`,
});

const aiLayoutImprovementSuggestionsFlow = ai.defineFlow(
  {
    name: 'aiLayoutImprovementSuggestionsFlow',
    inputSchema: AILayoutImprovementSuggestionsInputSchema,
    outputSchema: AILayoutImprovementSuggestionsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) throw new Error("AI không thể tạo gợi ý cải thiện.");
    return output;
  }
);
