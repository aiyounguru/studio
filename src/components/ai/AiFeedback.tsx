"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, Lightbulb, Loader2, Sparkles, CheckCircle2, ChevronRight } from 'lucide-react';
import { evaluateLayout, AiLayoutEvaluationOutput } from '@/ai/flows/ai-layout-evaluation-flow';
import { aiLayoutImprovementSuggestions, AILayoutImprovementSuggestionsOutput } from '@/ai/flows/ai-layout-improvement-suggestions';
import { generateLayoutDescription } from '@/lib/classroom-utils';
import { Point, Line } from '@/types/canvas';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface AiFeedbackProps {
  points: Point[];
  lines: Line[];
}

export function AiFeedback({ points, lines }: AiFeedbackProps) {
  const [loading, setLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<AiLayoutEvaluationOutput | null>(null);
  const [improvements, setImprovements] = useState<AILayoutImprovementSuggestionsOutput | null>(null);

  const analyzeLayout = async () => {
    if (points.length < 3) return;
    setLoading(true);
    try {
      const description = generateLayoutDescription(points, lines);
      const [evalRes, improveRes] = await Promise.all([
        evaluateLayout({ layoutDescription: description }),
        aiLayoutImprovementSuggestions({ drawnLayoutDescription: description })
      ]);
      setEvaluation(evalRes);
      setImprovements(improveRes);
    } catch (error) {
      console.error("AI Analysis failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      <Button 
        onClick={analyzeLayout} 
        disabled={loading || points.length < 3}
        className="w-full h-12 bg-accent hover:bg-accent/90 text-accent-foreground font-bold shadow-lg gap-2"
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
        Phân tích bằng AI
      </Button>

      <ScrollArea className="flex-1">
        <div className="space-y-4 pr-3">
          {evaluation && (
            <Card className="border-primary/20 overflow-hidden">
              <CardHeader className="bg-primary/5 p-4 flex flex-row items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-primary" />
                <CardTitle className="text-sm">Đánh giá cấu trúc</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {evaluation.assessment}
                </p>
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-primary uppercase tracking-wider">Điểm cần lưu ý:</h4>
                  {evaluation.suggestions.map((s, i) => (
                    <div key={i} className="flex gap-2 text-sm items-start">
                      <div className="mt-1 shrink-0"><CheckCircle2 className="w-3.5 h-3.5 text-accent" /></div>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {improvements && (
            <Card className="border-accent/30 overflow-hidden">
              <CardHeader className="bg-accent/10 p-4 flex flex-row items-center gap-2">
                <Lightbulb className="w-5 h-5 text-accent-foreground" />
                <CardTitle className="text-sm">Gợi ý cải thiện</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                {improvements.suggestions.map((s, i) => (
                  <div key={i} className="group p-3 rounded-lg border border-transparent hover:border-accent/20 hover:bg-accent/5 transition-all">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs font-bold text-accent-foreground">Gợi ý {i + 1}</span>
                    </div>
                    <p className="text-sm font-medium mb-1">{s.description}</p>
                    {s.reason && (
                      <p className="text-xs text-muted-foreground italic">
                        &quot;{s.reason}&quot;
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {!evaluation && !loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4 bg-muted/30 rounded-xl border border-dashed">
              <div className="bg-white p-3 rounded-full mb-4 shadow-sm">
                <BrainCircuit className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-headline text-sm font-bold mb-1">Bắt đầu thiết kế</h3>
              <p className="text-xs text-muted-foreground">
                Hãy vẽ cấu trúc tường phòng học của bạn trên lưới, sau đó nhấn nút phân tích để AI đưa ra nhận xét.
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}