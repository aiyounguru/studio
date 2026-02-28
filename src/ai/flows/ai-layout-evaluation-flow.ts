
'use server';
/**
 * @fileOverview A Genkit flow for evaluating classroom layouts with scoring and fallback logic.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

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

const evaluateLayoutPrompt = ai.definePrompt({
  name: 'evaluateLayoutPrompt',
  model: 'googleai/gemini-1.5-flash',
  input: { schema: AiLayoutEvaluationInputSchema },
  output: { schema: AiLayoutEvaluationOutputSchema },
  prompt: `Bạn là một chuyên gia thiết kế kiến trúc nội thất lớp học đẳng cấp thế giới. 
Nhiệm vụ của bạn là đánh giá bản vẽ lớp học dựa trên các tiêu chí: Luồng di chuyển, Khả năng tiếp cận, Sự thông thoáng, và Bố trí nội thất khoa học.

Hãy cung cấp:
1. Một điểm số từ 0-100.
2. Một đoạn nhận xét tổng quát sâu sắc.
3. Danh sách các điểm mạnh nổi bật.
4. Danh sách các điểm yếu cần cải thiện.

Thông tin bản vẽ (đơn vị ô lưới 40px):
{{{layoutDescription}}}`,
});

export async function evaluateLayout(
  input: AiLayoutEvaluationInput
): Promise<AiLayoutEvaluationOutput> {
  try {
    const { output } = await evaluateLayoutPrompt(input);
    if (!output) throw new Error("AI không trả về kết quả.");
    return output;
  } catch (error) {
    console.error("AI Error, using fallback:", error);
    // Chế độ giả lập khi AI lỗi
    const hasWindows = input.layoutDescription.includes("Cửa sổ");
    const hasObjects = input.layoutDescription.includes("Đồ vật");
    
    return {
      score: hasWindows && hasObjects ? 75 : 40,
      assessment: "Đây là kết quả phân tích sơ bộ từ hệ thống giả lập vì kết nối AI đang gặp sự cố.",
      strengths: [
        "Cấu trúc phòng cơ bản đã được hình thành",
        hasWindows ? "Đã có hệ thống lấy sáng từ cửa sổ" : "Diện tích phòng được tận dụng tối đa"
      ],
      weaknesses: [
        !hasWindows ? "Thiếu cửa sổ để thông gió và ánh sáng tự nhiên" : "Vị trí đồ vật có thể tối ưu hơn",
        !hasObjects ? "Chưa có nội thất để đánh giá công năng sử dụng" : "Cần thêm không gian xanh trong lớp"
      ]
    };
  }
}
