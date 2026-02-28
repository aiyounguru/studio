"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, Lightbulb, Loader2, Sparkles, CheckCircle2, AlertTriangle, Sun, BookOpen, Coffee, ChevronRight } from 'lucide-react';
import { evaluateLayout, AiLayoutEvaluationOutput } from '@/ai/flows/ai-layout-evaluation-flow';
import { aiLayoutImprovementSuggestions, AILayoutImprovementSuggestionsOutput } from '@/ai/flows/ai-layout-improvement-suggestions';
import { generateLayoutDescription } from '@/lib/classroom-utils';
import { Point, Line, Opening, RoomObject } from '@/types/canvas';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface AiFeedbackProps {
  points: Point[];
  lines: Line[];
  openings: Opening[];
  objects: RoomObject[];
}

type AnalysisGoal = 'LEARNING' | 'REST' | 'LIGHTING';

export function AiFeedback({ points, lines, openings, objects }: AiFeedbackProps) {
  const [loading, setLoading] = useState(false);
  const [goalLoading, setGoalLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<AiLayoutEvaluationOutput | null>(null);
  const [improvements, setImprovements] = useState<AILayoutImprovementSuggestionsOutput | null>(null);
  const [activeGoal, setActiveGoal] = useState<AnalysisGoal>('LEARNING');
  const { toast } = useToast();

  const analyzeGeneral = async () => {
    if (points.length < 3 && lines.length === 0) {
      toast({
        variant: "destructive",
        title: "Thiếu dữ liệu",
        description: "Vui lòng vẽ ít nhất 3 bức tường để hệ thống có thể đánh giá."
      });
      return;
    }

    setLoading(true);
    try {
      const description = generateLayoutDescription(points, lines, openings, objects);
      const evalRes = await evaluateLayout({ 
        layoutDescription: description,
        rawState: { points, lines, openings, objects }
      });
      
      setEvaluation(evalRes);
      analyzeGoal('LEARNING');
      
      toast({
        title: "Phân tích hoàn tất",
        description: evalRes.assessment.includes("Phân tích Nội bộ") 
          ? "Đã chấm điểm bằng Engine nội bộ." 
          : "Đã chấm điểm thành công bằng AI."
      });
    } catch (error: any) {
      console.error("Evaluation failed:", error);
      toast({
        variant: "destructive",
        title: "Lỗi phân tích",
        description: "Không thể thực hiện đánh giá ngay lúc này."
      });
    } finally {
      setLoading(false);
    }
  };

  const analyzeGoal = async (goal: AnalysisGoal) => {
    setActiveGoal(goal);
    setGoalLoading(true);
    try {
      const description = generateLayoutDescription(points, lines, openings, objects);
      const improveRes = await aiLayoutImprovementSuggestions({ 
        drawnLayoutDescription: description,
        goal,
        rawState: { openings, objects }
      });
      setImprovements(improveRes);
    } catch (error: any) {
      console.error("Goal suggestions failed:", error);
    } finally {
      setGoalLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 50) return "text-orange-500";
    return "text-red-500";
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      <Button 
        onClick={analyzeGeneral} 
        disabled={loading}
        className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-lg gap-2"
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
        Đánh giá & Chấm điểm
      </Button>

      <ScrollArea className="flex-1">
        <div className="space-y-4 pr-3">
          {evaluation && (
            <Card className="border-primary/20 overflow-hidden shadow-sm">
              <CardHeader className="bg-primary/5 p-4 flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5 text-primary" />
                    <CardTitle className="text-sm font-bold">Chỉ số thiết kế</CardTitle>
                  </div>
                  <Badge variant="outline" className={cn("text-lg font-black", getScoreColor(evaluation.score))}>
                    {evaluation.score}/100
                  </Badge>
                </div>
                <Progress value={evaluation.score} className="h-2" />
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed italic">
                  &quot;{evaluation.assessment}&quot;
                </p>
                
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black text-green-600 uppercase tracking-widest flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Điểm mạnh
                    </h4>
                    {evaluation.strengths.map((s, i) => (
                      <div key={i} className="text-xs bg-green-50 p-2 rounded-md border border-green-100 flex gap-2">
                        <span className="text-green-600 font-bold">•</span>
                        {s}
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black text-orange-600 uppercase tracking-widest flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Cần cải thiện
                    </h4>
                    {evaluation.weaknesses.map((w, i) => (
                      <div key={i} className="text-xs bg-orange-50 p-2 rounded-md border border-orange-100 flex gap-2">
                        <span className="text-orange-600 font-bold">•</span>
                        {w}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {evaluation && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Lightbulb className="w-4 h-4 text-accent" />
                <h3 className="text-sm font-bold text-primary">Tối ưu theo mục đích</h3>
              </div>
              
              <Tabs value={activeGoal} onValueChange={(v) => analyzeGoal(v as AnalysisGoal)}>
                <TabsList className="grid grid-cols-3 w-full h-9 p-1">
                  <TabsTrigger value="LEARNING" className="text-[10px] font-bold gap-1">
                    <BookOpen className="w-3 h-3" /> Học tập
                  </TabsTrigger>
                  <TabsTrigger value="REST" className="text-[10px] font-bold gap-1">
                    <Coffee className="w-3 h-3" /> Nghỉ ngơi
                  </TabsTrigger>
                  <TabsTrigger value="LIGHTING" className="text-[10px] font-bold gap-1">
                    <Sun className="w-3 h-3" /> Ánh sáng
                  </TabsTrigger>
                </TabsList>
                
                <div className="mt-3">
                  {goalLoading ? (
                    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-accent" />
                      <span className="text-xs font-medium">Đang tính toán...</span>
                    </div>
                  ) : improvements && (
                    <div className="space-y-3">
                      {improvements.suggestions.map((s, i) => (
                        <Card key={i} className="border-accent/20 bg-accent/5">
                          <CardContent className="p-3 space-y-2">
                            <h5 className="text-xs font-bold text-accent-foreground flex items-center gap-2">
                              <ChevronRight className="w-3 h-3" /> {s.title}
                            </h5>
                            <p className="text-[11px] leading-relaxed">{s.description}</p>
                            <div className="text-[10px] text-muted-foreground bg-white/50 p-1.5 rounded italic">
                              Lý do: {s.reason}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </Tabs>
            </div>
          )}

          {!evaluation && !loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4 bg-muted/30 rounded-xl border border-dashed border-primary/20">
              <div className="bg-white p-4 rounded-full mb-4 shadow-sm">
                <BrainCircuit className="w-10 h-10 text-primary/40" />
              </div>
              <h3 className="font-headline text-sm font-bold mb-2">Chưa có dữ liệu đánh giá</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Sau khi vẽ tường và đặt đồ vật, hãy nhấn nút phía trên để xem phân tích khoa học không gian của bạn.
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
