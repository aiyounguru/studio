'use server';
/**
 * @fileOverview A Genkit flow for evaluating classroom layouts with scoring and detailed analysis.
 */

import {ai} from '@/ai/genkit';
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
  input: {schema: AiLayoutEvaluationInputSchema},
  output: {schema: AiLayoutEvaluationOutputSchema},
  prompt: `Bạn là một chuyên gia thiết kế kiến trúc nội thất lớp học. 
Nhiệm vụ của bạn là đánh giá bản vẽ lớp học dựa trên các tiêu chí: Luồng di chuyển, Khả năng tiếp cận, Sự thông thoáng, và Bố trí nội thất.

Hãy cung cấp:
1. Một điểm số từ 0-100.
2. Một đoạn nhận xét tổng quát.
3. Danh sách các điểm mạnh nổi bật.
4. Danh sách các điểm yếu cần khắc phục.

Thông tin bản vẽ:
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
    return output!;
  }
);
