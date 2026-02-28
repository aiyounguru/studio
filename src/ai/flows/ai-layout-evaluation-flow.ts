'use server';
/**
 * @fileOverview Nâng cấp hệ thống đánh giá bố cục với bộ quy tắc kiến trúc chuyên sâu.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { analyzeLayout } from '@/lib/classroom-utils';

const AiLayoutEvaluationInputSchema = z.object({
  layoutDescription: z.string(),
  rawState: z.any().optional(), // Nhận trạng thái thô để phân tích bằng bộ quy tắc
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

Thông tin bản vẽ:
{{{layoutDescription}}}`,
});

export async function evaluateLayout(
  input: AiLayoutEvaluationInput
): Promise<AiLayoutEvaluationOutput> {
  try {
    const { output } = await evaluateLayoutPrompt(input);
    if (!output) throw new Error("AI Service Unavailable");
    return output;
  } catch (error) {
    // ENGINE CHẤM ĐIỂM NỘI BỘ (RULE-BASED ENGINE)
    const { points, lines, openings, objects } = input.rawState || { points: [], lines: [], openings: [], objects: [] };
    const stats = analyzeLayout(points, lines, openings, objects);
    
    let score = 0;
    const strengths: string[] = [];
    const weaknesses: string[] = [];

    // 1. Chấm điểm Cấu trúc (Tối đa 30đ)
    if (stats.isRoomClosed) {
      score += 20;
      strengths.push("Không gian lớp học được xác định rõ ràng với hệ thống tường bao quanh.");
    } else {
      weaknesses.push("Cấu trúc phòng chưa hoàn thiện, thiếu tường bao để phân tách không gian.");
    }
    if (stats.numDoors > 0) {
      score += 10;
      strengths.push("Đã bố trí cửa ra vào đảm bảo tính tiếp cận.");
    } else {
      weaknesses.push("Thiếu cửa ra vào, ảnh hưởng nghiêm trọng đến luồng di chuyển an toàn.");
    }

    // 2. Chấm điểm Ánh sáng & Thông thoáng (Tối đa 20đ)
    if (stats.numWindows > 0) {
      score += Math.min(stats.numWindows * 10, 20);
      strengths.push(`Tận dụng tốt ánh sáng tự nhiên với ${stats.numWindows} ô cửa sổ.`);
    } else {
      weaknesses.push("Thiếu cửa sổ dẫn đến không gian có thể bị bí bách và thiếu sáng.");
    }

    // 3. Chấm điểm Nội thất (Tối đa 30đ)
    if (stats.numFurniture > 0) {
      score += Math.min(stats.numFurniture * 5, 25);
      if (stats.furnitureDensity < 15) {
        score += 5;
        strengths.push("Mật độ nội thất vừa phải, tạo không gian học tập thông thoáng.");
      } else {
        weaknesses.push("Mật độ đồ vật quá cao, có thể gây cản trở hoạt động của học sinh.");
      }
    } else {
      weaknesses.push("Chưa bố trí nội thất, không gian hiện tại chỉ là phòng trống.");
    }

    // 4. Kiểm tra Vi phạm thiết kế (Trừ điểm)
    if (stats.hasObstructions.length > 0) {
      score -= stats.hasObstructions.length * 10;
      stats.hasObstructions.forEach(obs => weaknesses.push(obs));
    }

    score = Math.max(Math.min(score, 100), 10); // Đảm bảo điểm từ 10-100

    let assessment = "Bản thiết kế cơ bản đã hình thành được khung nhìn kiến trúc.";
    if (score > 80) assessment = "Một thiết kế lớp học tuyệt vời, đảm bảo cả công năng sử dụng lẫn sự thông thoáng lý tưởng.";
    else if (score > 60) assessment = "Bố cục lớp học ở mức khá, cần tinh chỉnh thêm vị trí đồ vật để tối ưu hóa lối đi.";
    else if (score > 40) assessment = "Thiết kế cần bổ sung thêm các yếu tố cơ bản như cửa sổ hoặc giảm bớt sự chồng chéo nội thất.";

    return {
      score,
      assessment: `(Phân tích Nội bộ) ${assessment}`,
      strengths: strengths.length > 0 ? strengths : ["Có ý tưởng thiết kế ban đầu"],
      weaknesses: weaknesses.length > 0 ? weaknesses : ["Cần thêm các chi tiết trang trí"]
    };
  }
}
