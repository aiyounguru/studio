
'use server';
/**
 * @fileOverview A Genkit flow for evaluating classroom layouts with scoring and detailed analysis.
 */

import {ai, googleAIPlugin} from '@/ai/genkit';
import {z} from 'genkit';

const AiLayoutEvaluationInputSchema = z.object({
  layoutDescription: z.string(),
});
export type AiLayoutEvaluationInput = z.infer<typeof AiLayoutEvaluationInputSchema>;

const AiLayoutEvaluationOutputSchema = z.object({
  score: z.number().describe('Điểm số tổng thể của thiết kế trên thang 100.'),
  assessment: z.string().describe('Nhận xét tổng quát về bố cục.'),
  strengths: z.array(z.string()).describe('Danh sách các điểm mạnh.'),
  weaknesses: z.array(z.string()).describe('Danh sách các điểm yếu hoặc hạn chế.'),
});
export type AiLayoutEvaluationOutput = z.infer<typeof AiLayoutEvaluationOutputSchema>;

export async function evaluateLayout(
  input: AiLayoutEvaluationInput
): Promise<AiLayoutEvaluationOutput> {
  return evaluateLayoutFlow(input);
}

const evaluateLayoutPrompt = ai.definePrompt({
  name: 'evaluateLayoutPrompt',
  // Sử dụng tham chiếu mô hình trực tiếp từ plugin để tránh lỗi 404
  model: googleAIPlugin.model('gemini-1.5-flash'),
  input: {schema: AiLayoutEvaluationInputSchema},
  output: {schema: AiLayoutEvaluationOutputSchema},
  config: {
    safetySettings: [
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
    ]
  },
  prompt: `Bạn là một chuyên gia thiết kế kiến trúc nội thất lớp học đẳng cấp thế giới. 
Nhiệm vụ của bạn là đánh giá bản vẽ lớp học dựa trên các tiêu chí: Luồng di chuyển, Khả năng tiếp cận, Sự thông thoáng, và Bố trí nội thất khoa học.

Hãy cung cấp:
1. Một điểm số từ 0-100 (Ví dụ: 85).
2. Một đoạn nhận xét tổng quát sâu sắc (khoảng 2-3 câu).
3. Danh sách các điểm mạnh nổi bật của bố cục hiện tại.
4. Danh sách các điểm yếu hoặc điểm cần cải thiện để không gian tốt hơn.

Thông tin bản vẽ (đơn vị ô lưới 40px):
{{{layoutDescription}}}`,
});

const evaluateLayoutFlow = ai.defineFlow(
  {
    name: 'evaluateLayoutFlow',
    inputSchema: AiLayoutEvaluationInputSchema,
    outputSchema: AiLayoutEvaluationOutputSchema,
  },
  async input => {
    const {output} = await evaluateLayoutPrompt(input);
    if (!output) throw new Error("AI không thể tạo phản hồi đánh giá. Vui lòng thử lại.");
    return output;
  }
);
