
'use server';
/**
 * @fileOverview AI suggestions flow with fallback logic for stability.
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

const aiLayoutImprovementSuggestionsPrompt = ai.definePrompt({
  name: 'aiLayoutImprovementSuggestionsPrompt',
  model: 'googleai/gemini-1.5-flash',
  input: { schema: AILayoutImprovementSuggestionsInputSchema },
  output: { schema: AILayoutImprovementSuggestionsOutputSchema },
  prompt: `Bạn là chuyên gia thiết kế lớp học. Dựa trên bản vẽ, hãy đưa ra 3 gợi ý tối ưu cho mục tiêu: {{goal}}.
  
Thông tin bản vẽ:
{{{drawnLayoutDescription}}}`,
});

export async function aiLayoutImprovementSuggestions(
  input: AILayoutImprovementSuggestionsInput
): Promise<AILayoutImprovementSuggestionsOutput> {
  try {
    const { output } = await aiLayoutImprovementSuggestionsPrompt(input);
    if (!output) throw new Error("AI không trả về gợi ý.");
    return output;
  } catch (error) {
    console.error("AI Suggestion Error, using fallback:", error);
    // Giả lập gợi ý khi AI lỗi
    const fallbacks: Record<string, any[]> = {
      LEARNING: [{ title: "Sắp xếp bàn ghế hình chữ U", description: "Di chuyển các bàn học về phía tường để tạo khoảng trống ở giữa.", reason: "Giúp học sinh dễ dàng thảo luận nhóm và quan sát giáo viên." }],
      REST: [{ title: "Tạo góc thư giãn", description: "Đặt các kệ sách hoặc thảm ở góc xa cửa ra vào.", reason: "Tạo sự yên tĩnh tách biệt với luồng di chuyển chính." }],
      LIGHTING: [{ title: "Tối ưu ánh sáng tự nhiên", description: "Đảm bảo bàn học không chắn cửa sổ.", reason: "Tận dụng tối đa nguồn sáng từ bên ngoài." }]
    };
    
    return {
      suggestions: [
        ...(fallbacks[input.goal] || fallbacks.LEARNING),
        { title: "Kiểm tra luồng di chuyển", description: "Giữ cho lối đi từ cửa vào lớp luôn thông thoáng ít nhất 80px.", reason: "Đảm bảo an toàn khi di chuyển trong lớp học." },
        { title: "Bố trí bảng viết", description: "Đặt bảng ở bức tường đối diện với nguồn sáng mạnh nhất.", reason: "Tránh hiện tượng lóa mắt khi nhìn lên bảng." }
      ]
    };
  }
}
