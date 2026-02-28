"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, Loader2, Sparkles, CheckCircle2, AlertTriangle, Sun, BookOpen, Coffee, Wand2, Zap, RotateCcw } from 'lucide-react';
import { evaluateLayout, AiLayoutEvaluationOutput } from '@/ai/flows/ai-layout-evaluation-flow';
import { generateLayoutDescription, calculateOptimizedLayout } from '@/lib/classroom-utils';
import { Point, Line, Opening, RoomObject, OptimizationGoal } from '@/types/canvas';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

interface AiFeedbackProps {
  points: Point[];
  lines: Line[];
  openings: Opening[];
  objects: RoomObject[];
  onApplyOptimization: (newObjects: RoomObject[]) => void;
  onRevertOptimization: () => void;
  hasBackup: boolean;
}

export function AiFeedback({ 
  points, lines, openings, objects, onApplyOptimization, onRevertOptimization, hasBackup 
}: AiFeedbackProps) {
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState<OptimizationGoal | null>(null);
  const [evaluation, setEvaluation] = useState<AiLayoutEvaluationOutput | null>(null);
  const { toast } = useToast();

  const runEvaluation = async (currentPoints: Point[], currentLines: Line[], currentOpenings: Opening[], currentObjects: RoomObject[]) => {
    if (currentPoints.length < 3) {
      toast({
        variant: "destructive",
        title: "Chưa đủ dữ liệu",
        description: "Vui lòng phác thảo tường phòng trước khi đánh giá."
      });
      return;
    }

    setLoading(true);
    try {
      const description = generateLayoutDescription(currentPoints, currentLines, currentOpenings, currentObjects);
      const evalRes = await evaluateLayout({ 
        layoutDescription: description,
        rawState: { points: currentPoints, lines: currentLines, openings: currentOpenings, objects: currentObjects }
      });
      setEvaluation(evalRes);
    } catch (error) {
      toast({ variant: "destructive", title: "Lỗi", description: "Không thể thực hiện đánh giá." });
    } finally {
      setLoading(false);
    }
  };

  const handleOptimize = (goal: OptimizationGoal) => {
    if (objects.length === 0) {
      toast({ variant: "destructive", title: "Không có đồ vật", description: "Thêm ít nhất một đồ vật để sắp xếp." });
      return;
    }

    setOptimizing(goal);
    // Giả lập thời gian AI tính toán
    setTimeout(async () => {
      const optimized = calculateOptimizedLayout(points, openings, objects, goal);
      onApplyOptimization(optimized);
      setOptimizing(null);
      
      // Chạy đánh giá lại ngay lập tức với dữ liệu mới để cập nhật điểm số
      await runEvaluation(points, lines, openings, optimized);
      
      toast({
        title: "Đã tối ưu!",
        description: `Đồ vật đã được sắp xếp lại. Điểm số đã được cập nhật.`
      });
    }, 600);
  };

  const handleRevert = async () => {
    onRevertOptimization();
    // Chúng ta không có backup objects ở đây trực tiếp, nhưng page.tsx sẽ lo việc cập nhật.
    // Để cập nhật điểm số sau khi khôi phục, ta đợi một chút để state kịp update
    setTimeout(() => {
      runEvaluation(points, lines, openings, objects);
    }, 50);
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      <Button 
        onClick={() => runEvaluation(points, lines, openings, objects)} 
        disabled={loading}
        className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-lg gap-2"
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
        Đánh giá phòng học
      </Button>

      <ScrollArea className="flex-1">
        <div className="space-y-4 pr-3 pb-6">
          {evaluation && (
            <>
              <Card className="border-primary/20 overflow-hidden shadow-sm">
                <CardHeader className="bg-primary/5 p-4 flex flex-col gap-3">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <BrainCircuit className="w-5 h-5 text-primary" />
                      <CardTitle className="text-sm font-bold">Chỉ số phòng học</CardTitle>
                    </div>
                    <Badge variant="outline" className={cn("text-lg font-black", evaluation.score > 70 ? "text-green-600" : "text-orange-500")}>
                      {evaluation.score}/100
                    </Badge>
                  </div>
                  <Progress value={evaluation.score} className="h-2" />
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  <p className="text-sm text-muted-foreground italic leading-relaxed">
                    &quot;{evaluation.assessment}&quot;
                  </p>
                  
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black text-green-600 uppercase tracking-widest flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Ưu điểm
                      </h4>
                      {evaluation.strengths.map((s, i) => (
                        <div key={i} className="text-[11px] bg-green-50 p-2 rounded-md border border-green-100 flex gap-2">
                          <span className="text-green-600 font-bold">•</span> {s}
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black text-orange-600 uppercase tracking-widest flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Lưu ý
                      </h4>
                      {evaluation.weaknesses.map((w, i) => (
                        <div key={i} className="text-[11px] bg-orange-50 p-2 rounded-md border border-orange-100 flex gap-2">
                          <span className="text-orange-600 font-bold">•</span> {w}
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Separator className="my-2" />

              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4 text-accent" />
                    <h3 className="text-sm font-bold text-primary">Tối ưu tự động</h3>
                  </div>
                  {hasBackup && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 text-[10px] text-muted-foreground hover:text-primary gap-1"
                      onClick={handleRevert}
                    >
                      <RotateCcw className="w-3 h-3" />
                      Phòng gốc
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground px-1 mb-2">
                  Hệ thống sắp xếp đồ vật thông minh, không chồng chéo và nằm trong phòng.
                </p>

                <div className="grid grid-cols-1 gap-2">
                  <Button 
                    variant="outline" 
                    className="justify-start h-12 gap-3 hover:bg-blue-50 hover:border-blue-200"
                    onClick={() => handleOptimize('LEARNING')}
                    disabled={!!optimizing}
                  >
                    {optimizing === 'LEARNING' ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4 text-blue-600" />}
                    <div className="flex flex-col items-start text-left">
                      <span className="text-xs font-bold">Tối ưu Học tập</span>
                      <span className="text-[9px] opacity-70">Bàn học yên tĩnh, tập trung</span>
                    </div>
                  </Button>

                  <Button 
                    variant="outline" 
                    className="justify-start h-12 gap-3 hover:bg-orange-50 hover:border-orange-200"
                    onClick={() => handleOptimize('REST')}
                    disabled={!!optimizing}
                  >
                    {optimizing === 'REST' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Coffee className="w-4 h-4 text-orange-600" />}
                    <div className="flex flex-col items-start text-left">
                      <span className="text-xs font-bold">Tối ưu Nghỉ ngơi</span>
                      <span className="text-[9px] opacity-70">Sát tường, thoáng giữa phòng</span>
                    </div>
                  </Button>

                  <Button 
                    variant="outline" 
                    className="justify-start h-12 gap-3 hover:bg-yellow-50 hover:border-yellow-200"
                    onClick={() => handleOptimize('LIGHTING')}
                    disabled={!!optimizing}
                  >
                    {optimizing === 'LIGHTING' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sun className="w-4 h-4 text-yellow-600" />}
                    <div className="flex flex-col items-start text-left">
                      <span className="text-xs font-bold">Tối ưu Ánh sáng</span>
                      <span className="text-[9px] opacity-70">Bàn học gần cửa sổ nhất</span>
                    </div>
                  </Button>
                </div>
              </div>
            </>
          )}

          {!evaluation && !loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4 bg-muted/30 rounded-xl border border-dashed border-primary/20">
              <Zap className="w-10 h-10 text-primary/40 mb-4" />
              <h3 className="font-headline text-sm font-bold mb-2">Chờ phân tích</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Sau khi vẽ xong phòng và đặt đồ vật, nhấn nút trên cùng để kích hoạt công cụ tối ưu hóa.
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
