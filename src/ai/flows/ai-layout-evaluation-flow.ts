'use server';
/**
 * @fileOverview Chấm điểm góc học tập tại nhà.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { analyzeLayout } from '@/lib/classroom-utils';

const AiLayoutEvaluationInputSchema = z.object({
  layoutDescription: z.string(),
  rawState: z.any().optional(),
});
export type AiLayoutEvaluationInput = z.infer<typeof AiLayoutEvaluationInputSchema>;

const AiLayoutEvaluationOutputSchema = z.object({
  score: z.number(),
  assessment: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
});
export type AiLayoutEvaluationOutput = z.infer<typeof AiLayoutEvaluationOutputSchema>;

export async function evaluateLayout(
  input: AiLayoutEvaluationInput
): Promise<AiLayoutEvaluationOutput> {
  // Ưu tiên bộ quy tắc nội bộ để đảm bảo tốc độ và tính chính xác cho phòng học cá nhân
  const { points, lines, openings, objects } = input.rawState || { points: [], lines: [], openings: [], objects: [] };
  const stats = analyzeLayout(points, lines, openings, objects);
  
  let score = 20; // Điểm sàn
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  // 1. Cấu trúc (30đ)
  if (stats.isRoomClosed) {
    score += 20;
    strengths.push("Phòng có cấu trúc tường bao khép kín, yên tĩnh.");
  }
  if (stats.numDoors > 0) score += 10;
  else weaknesses.push("Thiếu cửa ra vào cho phòng học.");

  // 2. Tiện nghi & Ánh sáng (30đ)
  if (stats.numWindows > 0) {
    score += 15;
    strengths.push("Tận dụng được ánh sáng tự nhiên từ cửa sổ.");
  } else {
    weaknesses.push("Phòng thiếu cửa sổ, cần bổ sung đèn học cường độ cao.");
  }

  // 3. Nội thất (40đ)
  if (stats.numFurniture >= 2) {
    score += 25;
    strengths.push("Đã trang bị đầy đủ các vật dụng học tập cơ bản.");
  } else {
    weaknesses.push("Nội thất quá sơ sài, chưa đủ tiện nghi học tập.");
  }

  // Trừ điểm vi phạm
  if (stats.hasObstructions.length > 0) {
    score -= stats.hasObstructions.length * 15;
    stats.hasObstructions.forEach(obs => weaknesses.push(obs));
  }

  score = Math.max(Math.min(score, 100), 10);

  let assessment = "Góc học tập cá nhân cần được sắp xếp lại để tối ưu không gian.";
  if (score > 80) assessment = "Một không gian học tập tại gia lý tưởng, khoa học và thoáng đãng.";
  else if (score > 60) assessment = "Bố cục khá tốt, hãy chú ý hơn về hướng ngồi so với ánh sáng.";

  return {
    score,
    assessment,
    strengths: strengths.length > 0 ? strengths : ["Đã xác định không gian học tập"],
    weaknesses: weaknesses.length > 0 ? weaknesses : ["Cần thêm các chi tiết decor"]
  };
}
