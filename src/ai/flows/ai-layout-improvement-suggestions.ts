'use server';
/**
 * @fileOverview AI suggestions flow focused on specific goals like Learning, Rest, or Lighting.
 */

import { ai } from '@/ai/genkit';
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
  input: { schema: AILayoutImprovementSuggestionsInputSchema },
  output: { schema: AILayoutImprovementSuggestionsOutputSchema },
  prompt: `Bạn là chuyên gia tư vấn thiết kế không gian học tập. 
Dựa trên bản vẽ hiện tại, hãy đưa ra các gợi ý bố trí lại đồ vật để tối ưu cho mục tiêu: {{goal}}.

- Nếu goal là LEARNING: Tập trung vào sự tập trung của học sinh, vị trí bảng, bàn ghế để dễ quan sát và thảo luận.
- Nếu goal là REST: Tập trung vào sự thoải mái, không gian mở, tránh xa các luồng di chuyển chính.
- Nếu goal là LIGHTING: Tập trung vào vị trí cửa sổ so với bàn học để tránh chói mắt và tận dụng ánh sáng tự nhiên.

Thông tin bản vẽ hiện tại:
{{{drawnLayoutDescription}}}

Hãy đưa ra ít nhất 3 gợi ý cụ thể.`,
});

const aiLayoutImprovementSuggestionsFlow = ai.defineFlow(
  {
    name: 'aiLayoutImprovementSuggestionsFlow',
    inputSchema: AILayoutImprovementSuggestionsInputSchema,
    outputSchema: AILayoutImprovementSuggestionsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
