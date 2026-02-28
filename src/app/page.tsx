"use client";

import React, { useState, useEffect } from 'react';
import { CanvasGrid } from '@/components/canvas/CanvasGrid';
import { Toolbox } from '@/components/canvas/Toolbox';
import { AiFeedback } from '@/components/ai/AiFeedback';
import { Point, Line, Tool, RoomObject } from '@/types/canvas';
import { Layout, Palette, Home, Info, HelpCircle, Lock, Unlock, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function SmartClassCanvas() {
  const [points, setPoints] = useState<Point[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [objects, setObjects] = useState<RoomObject[]>([]);
  const [currentTool, setCurrentTool] = useState<Tool>('POINT');
  const [isLocked, setIsLocked] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem('smartclass_canvas_state_v2');
    if (saved) {
      try {
        const { points: p, lines: l, objects: o, isLocked: lock } = JSON.parse(saved);
        setPoints(p || []);
        setLines(l || []);
        setObjects(o || []);
        setIsLocked(lock || false);
        if (lock) setCurrentTool('OBJECT_SELECT');
      } catch (e) {
        console.error("Failed to load saved state", e);
      }
    }
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (hasLoaded) {
      localStorage.setItem('smartclass_canvas_state_v2', JSON.stringify({ points, lines, objects, isLocked }));
    }
  }, [points, lines, objects, isLocked, hasLoaded]);

  const handleClear = () => {
    if (confirm("Bạn có chắc chắn muốn xóa tất cả bản vẽ?")) {
      setPoints([]);
      setLines([]);
      setObjects([]);
      setIsLocked(false);
      setCurrentTool('POINT');
    }
  };

  const toggleLock = () => {
    if (!isLocked && lines.length < 3) {
      alert("Bạn cần vẽ ít nhất 3 bức tường để hoàn thành căn phòng.");
      return;
    }
    const newLocked = !isLocked;
    setIsLocked(newLocked);
    setCurrentTool(newLocked ? 'OBJECT_SELECT' : 'POINT');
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
            <Button 
              variant={isLocked ? "outline" : "default"} 
              size="sm" 
              onClick={toggleLock}
              className={isLocked ? "border-primary text-primary" : "bg-green-600 hover:bg-green-700"}
            >
              {isLocked ? (
                <><Unlock className="w-4 h-4 mr-2" /> Chỉnh sửa phòng</>
              ) : (
                <><CheckCircle2 className="w-4 h-4 mr-2" /> Hoàn thành phòng</>
              )}
            </Button>
            <Badge variant="outline" className="border-accent text-accent-foreground font-bold">BETA</Badge>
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
            isLocked={isLocked}
            onAddObject={(name) => {
              const newObj: RoomObject = {
                id: crypto.randomUUID(),
                name,
                x: 120,
                y: 120,
                width: 80,
                height: 60,
                color: `hsl(${Math.random() * 360}, 70%, 80%)`
              };
              setObjects([...objects, newObj]);
            }}
          />
          <div className="mt-auto p-4 bg-primary/5 rounded-xl border border-primary/10">
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-4 h-4 text-primary" />
              <h4 className="text-xs font-bold text-primary">Hướng dẫn</h4>
            </div>
            <ul className="text-[11px] text-muted-foreground space-y-2 list-disc pl-4 leading-relaxed">
              {!isLocked ? (
                <>
                  <li>Vẽ cấu trúc tường trước khi thêm đồ vật.</li>
                  <li>Nhấp "Hoàn thành" để bắt đầu đặt nội thất.</li>
                </>
              ) : (
                <>
                  <li>Nhập tên đồ vật và nhấn "Thêm".</li>
                  <li>Kéo đồ vật để di chuyển trong phòng.</li>
                  <li>Đồ vật không thể di chuyển ra ngoài tường.</li>
                </>
              )}
            </ul>
          </div>
        </aside>

        {/* Center - Drawing Canvas */}
        <section className="flex-1 p-8 bg-[#F0F1FB]/30 relative flex items-center justify-center overflow-auto">
          <div className="w-full max-w-5xl">
            <div className="mb-4 flex justify-between items-end">
              <div>
                <h2 className="text-lg font-headline font-bold mb-1">
                  {isLocked ? "Bố trí nội thất" : "Thiết kế cấu trúc"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {isLocked ? "Kéo thả các đồ vật vào vị trí tối ưu" : "Phác thảo cấu trúc tường phòng học của bạn"}
                </p>
              </div>
              {isLocked && (
                <Badge className="bg-primary/10 text-primary border-primary/20 flex gap-1.5 items-center">
                  <Lock className="w-3 h-3" /> Cấu trúc đã khóa
                </Badge>
              )}
            </div>
            <CanvasGrid 
              points={points} 
              lines={lines} 
              objects={objects}
              tool={currentTool}
              isLocked={isLocked}
              onUpdate={(p, l) => { setPoints(p); setLines(l); }}
              onUpdateObjects={setObjects}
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
          <span>Trạng thái: {isLocked ? "Chế độ nội thất" : "Chế độ xây dựng"}</span>
          <span className="w-1 h-1 rounded-full bg-muted" />
          <span>Đồ vật: {objects.length}</span>
        </div>
        <div>
          <span>SmartClass Canvas v1.1 &copy; 2024</span>
        </div>
      </footer>
    </div>
  );
}
