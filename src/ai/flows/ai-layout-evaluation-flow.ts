'use server';
/**
 * @fileOverview A Genkit flow for evaluating classroom layouts based on user drawings.
 *
 * - evaluateLayout - A function that handles the classroom layout evaluation process.
 * - AiLayoutEvaluationInput - The input type for the evaluateLayout function.
 * - AiLayoutEvaluationOutput - The return type for the evaluateLayout function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AiLayoutEvaluationInputSchema = z.object({
  layoutDescription: z
    .string()
    .describe(
      'Mô tả chi tiết bố cục lớp học đã vẽ, bao gồm hình dạng, kích thước, cấu trúc tường và bất kỳ chi tiết liên quan nào khác.'
    ),
});
export type AiLayoutEvaluationInput = z.infer<
  typeof AiLayoutEvaluationInputSchema
>;

const AiLayoutEvaluationOutputSchema = z.object({
  assessment: z
    .string()
    .describe(
      'Đánh giá tổng thể về bố cục lớp học đã vẽ, bao gồm điểm mạnh và điểm yếu về luồng di chuyển, khả năng tiếp cận và môi trường học tập.'
    ),
  suggestions: z
    .array(z.string())
    .describe(
      'Danh sách các đề xuất cải tiến cụ thể để tối ưu hóa không gian, cải thiện luồng di chuyển, khả năng tiếp cận và tạo ra môi trường học tập tốt hơn.'
    ),
});
export type AiLayoutEvaluationOutput = z.infer<
  typeof AiLayoutEvaluationOutputSchema
>;

export async function evaluateLayout(
  input: AiLayoutEvaluationInput
): Promise<AiLayoutEvaluationOutput> {
  return evaluateLayoutFlow(input);
}

const evaluateLayoutPrompt = ai.definePrompt({
  name: 'evaluateLayoutPrompt',
  input: {schema: AiLayoutEvaluationInputSchema},
  output: {schema: AiLayoutEvaluationOutputSchema},
  prompt: `Bạn là một chuyên gia về thiết kế không gian lớp học. Nhiệm vụ của bạn là đánh giá bố cục lớp học do học sinh cung cấp, tập trung vào hiệu quả về luồng di chuyển, khả năng tiếp cận và môi trường học tập tổng thể.

Dựa trên mô tả bố cục sau, hãy đưa ra:
1.  **Đánh giá tổng thể** về bố cục hiện tại, nêu bật điểm mạnh và điểm yếu.
2.  **Đề xuất cải tiến** cụ thể để tối ưu hóa không gian, cải thiện luồng di chuyển, khả năng tiếp cận và tạo ra môi trường học tập tốt hơn.

Bố cục lớp học:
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
