'use server';
/**
 * @fileOverview Hệ thống gợi ý cải thiện dựa trên mục tiêu cụ thể và dữ liệu thực tế.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { analyzeLayout } from '@/lib/classroom-utils';

const AILayoutImprovementSuggestionsInputSchema = z.object({
  drawnLayoutDescription: z.string(),
  goal: z.enum(['LEARNING', 'REST', 'LIGHTING']),
  rawState: z.any().optional(),
});

export type AILayoutImprovementSuggestionsInput = z.infer<
  typeof AILayoutImprovementSuggestionsInputSchema
>;

const AILayoutImprovementSuggestionsOutputSchema = z.object({
  suggestions: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      reason: z.string(),
    })
  ),
});

export type AILayoutImprovementSuggestionsOutput = z.infer<
  typeof AILayoutImprovementSuggestionsOutputSchema
>;

const aiLayoutImprovementSuggestionsPrompt = ai.definePrompt({
  name: 'aiLayoutImprovementSuggestionsPrompt',
  model: 'googleai/gemini-1.5-flash',
  input: { schema: AILayoutImprovementSuggestionsInputSchema },
  output: { schema: AILayoutImprovementSuggestionsOutputSchema },
  prompt: `Dựa trên bản vẽ lớp học, hãy đưa ra 3 gợi ý cụ thể để tối ưu cho mục tiêu: {{goal}}.
  
Thông tin bản vẽ:
{{{drawnLayoutDescription}}}`,
});

export async function aiLayoutImprovementSuggestions(
  input: AILayoutImprovementSuggestionsInput
): Promise<AILayoutImprovementSuggestionsOutput> {
  try {
    const { output } = await aiLayoutImprovementSuggestionsPrompt(input);
    if (!output) throw new Error("AI Suggestion Error");
    return output;
  } catch (error) {
    const { openings, objects } = input.rawState || { openings: [], objects: [] };
    const stats = analyzeLayout([], [], openings, objects);
    
    const suggestions = [];

    if (input.goal === 'LEARNING') {
      suggestions.push({
        title: "Tạo khoảng trống trung tâm",
        description: "Dịch chuyển các đồ vật hiện có ra sát các bức tường.",
        reason: "Tạo không gian cho các hoạt động thảo luận nhóm và di chuyển chung."
      });
      if (stats.numFurniture < 2) {
        suggestions.push({
          title: "Bố trí thêm khu vực bảng",
          description: "Thêm ít nhất 1 kệ sách hoặc bàn giáo viên ở phía đối diện lối vào.",
          reason: "Giúp xác định rõ hướng tập trung của lớp học."
        });
      }
    } else if (input.goal === 'REST') {
      suggestions.push({
        title: "Góc yên tĩnh",
        description: "Bố trí các vật thể mềm hoặc thảm ở góc phòng xa nhất so với cửa ra vào.",
        reason: "Tận dụng góc chết để tạo không gian thư giãn ít tiếng ồn."
      });
    } else if (input.goal === 'LIGHTING') {
      if (stats.numWindows === 0) {
        suggestions.push({
          title: "Bổ sung cửa sổ",
          description: "Thêm ít nhất 2 ô cửa sổ ở hai bức tường đối diện nhau.",
          reason: "Tạo sự đối lưu không khí và tối đa hóa ánh sáng tự nhiên."
        });
      }
      suggestions.push({
        title: "Tránh chắn sáng",
        description: "Di chuyển các đồ vật cao ra xa khu vực có cửa sổ.",
        reason: "Đảm bảo luồng sáng không bị che khuất, giúp phòng sáng đều hơn."
      });
    }

    // Gợi ý chung nếu vẫn thiếu
    if (suggestions.length < 3) {
      suggestions.push({
        title: "Thông thoáng lối đi",
        description: "Giữ khoảng cách giữa các đồ vật ít nhất là 2 ô lưới (80px).",
        reason: "Đảm bảo an toàn và thuận tiện khi học sinh di chuyển trong lớp."
      });
    }

    return { suggestions: suggestions.slice(0, 3) };
  }
}
