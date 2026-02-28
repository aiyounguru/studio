"use client";

import React, { useState, useEffect } from 'react';
import { CanvasGrid } from '@/components/canvas/CanvasGrid';
import { Toolbox } from '@/components/canvas/Toolbox';
import { AiFeedback } from '@/components/ai/AiFeedback';
import { Point, Line, Tool } from '@/types/canvas';
import { Layout, Palette, Home, Info, HelpCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function SmartClassCanvas() {
  const [points, setPoints] = useState<Point[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [currentTool, setCurrentTool] = useState<Tool>('POINT');
  const [hasLoaded, setHasLoaded] = useState(false);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem('smartclass_canvas_state');
    if (saved) {
      try {
        const { points: p, lines: l } = JSON.parse(saved);
        setPoints(p || []);
        setLines(l || []);
      } catch (e) {
        console.error("Failed to load saved state", e);
      }
    }
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (hasLoaded) {
      localStorage.setItem('smartclass_canvas_state', JSON.stringify({ points, lines }));
    }
  }, [points, lines, hasLoaded]);

  const handleClear = () => {
    if (confirm("Bạn có chắc chắn muốn xóa tất cả bản vẽ?")) {
      setPoints([]);
      setLines([]);
      setCurrentTool('POINT');
    }
  };

  return (
    <div className="min-h-screen bg-background font-body text-foreground flex flex-col">
      {/* Header */}
      <header className="h-16 border-b bg-white flex items-center justify-between px-8 shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-lg shadow-md">
            <Layout className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-headline font-black tracking-tight text-primary">SmartClass <span className="text-accent">Canvas</span></h1>
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">Kiến tạo không gian học tập</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <nav className="hidden md:flex items-center gap-4">
            <a href="#" className="text-sm font-semibold hover:text-primary transition-colors flex items-center gap-1.5"><Home className="w-4 h-4" /> Trang chủ</a>
            <a href="#" className="text-sm font-semibold hover:text-primary transition-colors flex items-center gap-1.5"><Palette className="w-4 h-4" /> Thư viện</a>
          </nav>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="border-accent text-accent-foreground font-bold">BETA</Badge>
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center cursor-pointer hover:bg-muted/80">
              <HelpCircle className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Toolbox */}
        <aside className="w-72 border-r bg-white/50 p-6 flex flex-col gap-6 shrink-0 overflow-y-auto">
          <Toolbox 
            currentTool={currentTool} 
            onToolSelect={setCurrentTool} 
            onClear={handleClear} 
          />
          <div className="mt-auto p-4 bg-primary/5 rounded-xl border border-primary/10">
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-4 h-4 text-primary" />
              <h4 className="text-xs font-bold text-primary">Hướng dẫn nhanh</h4>
            </div>
            <ul className="text-[11px] text-muted-foreground space-y-2 list-disc pl-4 leading-relaxed">
              <li>Nhấp vào giao điểm lưới để đặt điểm.</li>
              <li>Sử dụng công cụ "Nối tường" để kết nối các điểm.</li>
              <li>Dùng AI để đánh giá không gian sau khi hoàn tất.</li>
            </ul>
          </div>
        </aside>

        {/* Center - Drawing Canvas */}
        <section className="flex-1 p-8 bg-[#F0F1FB]/30 relative flex items-center justify-center overflow-auto">
          <div className="w-full max-w-5xl">
            <div className="mb-4 flex justify-between items-end">
              <div>
                <h2 className="text-lg font-headline font-bold mb-1">Bản vẽ thiết kế</h2>
                <p className="text-sm text-muted-foreground">Phác thảo cấu trúc tường phòng học của bạn</p>
              </div>
              <div className="flex gap-2 text-xs font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-primary" /> Điểm mốc</span>
                <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-accent" /> Đang chọn</span>
              </div>
            </div>
            <CanvasGrid 
              points={points} 
              lines={lines} 
              tool={currentTool}
              onUpdate={(p, l) => { setPoints(p); setLines(l); }}
            />
          </div>
        </section>

        {/* Right Sidebar - AI Feedback */}
        <aside className="w-80 border-l bg-white p-6 shrink-0 h-full">
          <AiFeedback points={points} lines={lines} />
        </aside>
      </main>

      {/* Footer / Status bar */}
      <footer className="h-8 border-t bg-white px-8 flex items-center justify-between text-[10px] text-muted-foreground font-medium shrink-0">
        <div className="flex items-center gap-4">
          <span>Trạng thái: Đã lưu</span>
          <span className="w-1 h-1 rounded-full bg-muted" />
          <span>Điểm: {points.length}</span>
          <span className="w-1 h-1 rounded-full bg-muted" />
          <span>Đường kẻ: {lines.length}</span>
        </div>
        <div>
          <span>SmartClass Canvas v1.0 &copy; 2024</span>
        </div>
      </footer>
    </div>
  );
}