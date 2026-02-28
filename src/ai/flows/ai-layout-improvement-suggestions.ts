'use server';
/**
 * @fileOverview This file defines a Genkit flow for providing AI-powered suggestions to improve a classroom layout.
 *
 * - aiLayoutImprovementSuggestions - A function that takes a classroom layout description and returns improvement suggestions.
 * - AILayoutImprovementSuggestionsInput - The input type for the aiLayoutImprovementSuggestions function.
 * - AILayoutImprovementSuggestionsOutput - The return type for the aiLayoutImprovementSuggestions function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AILayoutImprovementSuggestionsInputSchema = z.object({
  drawnLayoutDescription: z
    .string()
    .describe(
      'A textual description of the classroom layout, including its shape, dimensions, fixed features (e.g., doors, windows), and any internal partitions. Example: "A rectangular room, 10x8 units, with a door on the south wall and two windows on the north wall. No internal partitions."'
    ),
  learningEnvironmentGoal: z
    .string()
    .optional()
    .describe(
      'An optional description of the desired learning environment goal (e.g., "promote collaborative learning", "optimize for lectures", "flexible learning space").'
    ),
});

export type AILayoutImprovementSuggestionsInput = z.infer<
  typeof AILayoutImprovementSuggestionsInputSchema
>;

const AILayoutImprovementSuggestionsOutputSchema = z.object({
  suggestions: z
    .array(
      z.object({
        description: z
          .string()
          .describe('A specific, actionable suggestion for improving the layout.'),
        reason: z
          .string()
          .optional()
          .describe('The reasoning behind the suggestion.'),
      })
    )
    .describe('A list of concrete suggestions for improving the classroom layout.'),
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
  prompt: `Bạn là một chuyên gia thiết kế không gian lớp học. Nhiệm vụ của bạn là đưa ra các gợi ý cụ thể để cải thiện bố cục lớp học dựa trên mô tả đã cho. Các gợi ý nên tập trung vào việc tạo ra luồng di chuyển tốt hơn, tăng cường khả năng tiếp cận và tối ưu hóa môi trường học tập.

Mô tả bố cục lớp học hiện tại:
{{{drawnLayoutDescription}}}

{{#if learningEnvironmentGoal}}
Mục tiêu môi trường học tập mong muốn:
{{{learningEnvironmentGoal}}}
{{/if}}

Dựa trên những thông tin trên, hãy đưa ra một danh sách các gợi ý cải thiện. Mỗi gợi ý nên bao gồm một mô tả chi tiết về thay đổi đề xuất và lý do tại sao nó sẽ cải thiện không gian. Đảm bảo các gợi ý là thực tế và tập trung vào cấu trúc cơ bản của phòng, không phải đồ vật bên trong, trừ khi đồ vật đó là cố định (ví dụ: bảng trắng lớn, bục giảng cố định).
`,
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
