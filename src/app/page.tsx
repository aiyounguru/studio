"use client";

import React, { useState, useEffect } from 'react';
import { CanvasGrid } from '@/components/canvas/CanvasGrid';
import { Toolbox } from '@/components/canvas/Toolbox';
import { AiFeedback } from '@/components/ai/AiFeedback';
import { Point, Line, Tool, RoomObject, Opening } from '@/types/canvas';
import { Layout, Palette, Home, Lock, Unlock, CheckCircle2, ShieldCheck, Settings2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function SmartClassCanvas() {
  const [points, setPoints] = useState<Point[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [objects, setObjects] = useState<RoomObject[]>([]);
  const [openings, setOpenings] = useState<Opening[]>([]);
  const [currentTool, setCurrentTool] = useState<Tool>('POINT');
  const [isLocked, setIsLocked] = useState(false); // Locked structure (walls)
  const [isLayoutLocked, setIsLayoutLocked] = useState(false); // Locked objects
  const [hasLoaded, setHasLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [viewOffset, setViewOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const saved = localStorage.getItem('smartclass_canvas_state_v5');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        setPoints(data.points || []);
        setLines(data.lines || []);
        setObjects(data.objects || []);
        setOpenings(data.openings || []);
        setIsLocked(data.isLocked || false);
        setIsLayoutLocked(data.isLayoutLocked || false);
        if (data.isLayoutLocked) setCurrentTool('VIEW_ONLY');
        else if (data.isLocked) setCurrentTool('OBJECT_SELECT');
      } catch (e) {
        console.error("Failed to load saved state", e);
      }
    }
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (hasLoaded) {
      localStorage.setItem('smartclass_canvas_state_v5', JSON.stringify({ 
        points, lines, objects, openings, isLocked, isLayoutLocked 
      }));
    }
  }, [points, lines, objects, openings, isLocked, isLayoutLocked, hasLoaded]);

  const handleClear = () => {
    if (confirm("Bạn có chắc chắn muốn xóa tất cả bản vẽ?")) {
      setPoints([]);
      setLines([]);
      setObjects([]);
      setOpenings([]);
      setIsLocked(false);
      setIsLayoutLocked(false);
      setCurrentTool('POINT');
      setZoom(1);
      setViewOffset({ x: 0, y: 0 });
    }
  };

  const toggleStructureLock = () => {
    if (!isLocked && lines.length < 3) {
      alert("Bạn cần vẽ ít nhất 3 bức tường để hoàn thành căn phòng.");
      return;
    }
    const newLocked = !isLocked;
    setIsLocked(newLocked);
    setIsLayoutLocked(false);
    setCurrentTool(newLocked ? 'OBJECT_SELECT' : 'POINT');
  };

  const toggleLayoutLock = () => {
    const newLocked = !isLayoutLocked;
    setIsLayoutLocked(newLocked);
    setCurrentTool(newLocked ? 'VIEW_ONLY' : 'OBJECT_SELECT');
  };

  return (
    <div className="min-h-screen bg-background font-body text-foreground flex flex-col">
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
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {!isLayoutLocked && (
              <Button 
                variant={isLocked ? "outline" : "default"} 
                size="sm" 
                onClick={toggleStructureLock}
                className={isLocked ? "border-primary text-primary" : "bg-green-600 hover:bg-green-700"}
              >
                {isLocked ? (
                  <><Unlock className="w-4 h-4 mr-2" /> Sửa cấu trúc</>
                ) : (
                  <><CheckCircle2 className="w-4 h-4 mr-2" /> Xong cấu trúc</>
                )}
              </Button>
            )}
            
            {isLocked && (
              <Button 
                variant={isLayoutLocked ? "default" : "outline"} 
                size="sm" 
                onClick={toggleLayoutLock}
                className={isLayoutLocked ? "bg-primary" : "border-accent text-accent-foreground"}
              >
                {isLayoutLocked ? (
                  <><Settings2 className="w-4 h-4 mr-2" /> Sửa bố trí</>
                ) : (
                  <><ShieldCheck className="w-4 h-4 mr-2" /> Khóa thiết kế</>
                )}
              </Button>
            )}
          </div>
          <Badge variant="outline" className="border-accent text-accent-foreground font-bold">BETA</Badge>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <aside className="w-72 border-r bg-white/50 p-6 flex flex-col gap-6 shrink-0 overflow-y-auto">
          <Toolbox 
            currentTool={currentTool} 
            onToolSelect={setCurrentTool} 
            onClear={handleClear}
            isLocked={isLocked}
            isLayoutLocked={isLayoutLocked}
            zoom={zoom}
            onZoomChange={setZoom}
            onAddObject={(name) => {
              // Try to find a safe starting point (center of room bounds)
              let startX = 200;
              let startY = 200;
              if (points.length > 0) {
                const minX = Math.min(...points.map(p => p.x));
                const maxX = Math.max(...points.map(p => p.x));
                const minY = Math.min(...points.map(p => p.y));
                const maxY = Math.max(...points.map(p => p.y));
                startX = minX + (maxX - minX) / 2 - 40;
                startY = minY + (maxY - minY) / 2 - 30;
              }

              const newObj: RoomObject = {
                id: crypto.randomUUID(),
                name,
                x: startX,
                y: startY,
                width: 80,
                height: 60,
                color: `hsl(${Math.random() * 360}, 70%, 85%)`
              };
              setObjects([...objects, newObj]);
            }}
          />
        </aside>

        <section className="flex-1 p-8 bg-[#F0F1FB]/30 relative flex items-center justify-center overflow-hidden">
          <div className="w-full h-full flex flex-col items-center justify-center">
            <div className="mb-4 w-full max-w-5xl flex justify-between items-end">
              <div>
                <h2 className="text-lg font-headline font-bold mb-1 text-primary">
                  {isLayoutLocked ? "Chế độ xem" : isLocked ? "Bố trí nội thất" : "Thiết kế cấu trúc"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {isLayoutLocked ? "Thiết kế đã hoàn thành và sẵn sàng đánh giá" : isLocked ? "Sắp xếp không gian học tập khoa học" : "Phác thảo tường và các ô cửa"}
                </p>
              </div>
              <div className="flex gap-2">
                 <Badge className="bg-primary/10 text-primary border-primary/20 flex gap-1.5 items-center">
                  Zoom: {Math.round(zoom * 100)}%
                </Badge>
                {isLayoutLocked && (
                  <Badge className="bg-green-100 text-green-700 border-green-200 flex gap-1.5 items-center">
                    <ShieldCheck className="w-3 h-3" /> Thiết kế đã khóa
                  </Badge>
                )}
              </div>
            </div>
            <div className="w-full max-w-5xl h-[650px] overflow-hidden border-4 border-white rounded-2xl shadow-2xl bg-white relative">
              <CanvasGrid 
                points={points} 
                lines={lines} 
                objects={objects}
                openings={openings}
                tool={currentTool}
                isLocked={isLocked}
                isLayoutLocked={isLayoutLocked}
                zoom={zoom}
                viewOffset={viewOffset}
                onViewOffsetChange={setViewOffset}
                onUpdate={(p, l) => { setPoints(p); setLines(l); }}
                onUpdateObjects={setObjects}
                onUpdateOpenings={setOpenings}
              />
            </div>
          </div>
        </section>

        <aside className="w-80 border-l bg-white p-6 shrink-0 h-full">
          <AiFeedback 
            points={points} 
            lines={lines} 
            openings={openings}
            objects={objects}
          />
        </aside>
      </main>
    </div>
  );
}
