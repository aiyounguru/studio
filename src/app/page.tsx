"use client";

import React, { useState, useEffect } from 'react';
import { CanvasGrid } from '@/components/canvas/CanvasGrid';
import { Toolbox } from '@/components/canvas/Toolbox';
import { AiFeedback } from '@/components/ai/AiFeedback';
import { Point, Line, Tool, RoomObject, Opening } from '@/types/canvas';
import { Home, Lock, Unlock, CheckCircle2, ShieldCheck, Settings2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function SmartClassCanvas() {
  const [points, setPoints] = useState<Point[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [objects, setObjects] = useState<RoomObject[]>([]);
  const [openings, setOpenings] = useState<Opening[]>([]);
  const [backupObjects, setBackupObjects] = useState<RoomObject[] | null>(null);
  const [currentTool, setCurrentTool] = useState<Tool>('POINT');
  const [isLocked, setIsLocked] = useState(false); 
  const [isLayoutLocked, setIsLayoutLocked] = useState(false); 
  const [hasLoaded, setHasLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [viewOffset, setViewOffset] = useState({ x: 0, y: 0 });

  // Xử lý nạp dữ liệu từ URL (Chia sẻ thiết kế) hoặc LocalStorage
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedState = params.get('s');
    
    if (sharedState) {
      try {
        const decoded = JSON.parse(decodeURIComponent(escape(atob(sharedState))));
        setPoints(decoded.p || []);
        setLines(decoded.l || []);
        setObjects(decoded.o || []);
        setOpenings(decoded.op || []);
        setIsLocked(decoded.lk || false);
        setIsLayoutLocked(decoded.llk || false);
        // Xóa param sau khi nạp để tránh lặp
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch (e) {
        console.error("Lỗi giải mã thiết kế được chia sẻ", e);
      }
    } else {
      const saved = localStorage.getItem('study_room_canvas_state_v2');
      if (saved) {
        try {
          const data = JSON.parse(saved);
          setPoints(data.points || []);
          setLines(data.lines || []);
          setObjects(data.objects || []);
          setOpenings(data.openings || []);
          setIsLocked(data.isLocked || false);
          setIsLayoutLocked(data.isLayoutLocked || false);
        } catch (e) {
          console.error("Failed to load saved state", e);
        }
      }
    }
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (hasLoaded) {
      localStorage.setItem('study_room_canvas_state_v2', JSON.stringify({ 
        points, lines, objects, openings, isLocked, isLayoutLocked 
      }));
    }
  }, [points, lines, objects, openings, isLocked, isLayoutLocked, hasLoaded]);

  const handleClear = () => {
    if (confirm("Xóa tất cả và thiết kế lại từ đầu?")) {
      setPoints([]);
      setLines([]);
      setObjects([]);
      setOpenings([]);
      setBackupObjects(null);
      setIsLocked(false);
      setIsLayoutLocked(false);
      setCurrentTool('POINT');
    }
  };

  const toggleStructureLock = () => {
    if (!isLocked && lines.length < 3) {
      alert("Hãy vẽ các bức tường để tạo thành không gian phòng.");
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

  const handleApplyOptimization = (newObjects: RoomObject[]) => {
    if (!backupObjects) {
      setBackupObjects([...objects]);
    }
    setObjects(newObjects);
  };

  const handleRevertOptimization = () => {
    if (backupObjects) {
      setObjects([...backupObjects]);
      setBackupObjects(null);
    }
  };

  return (
    <div className="min-h-screen bg-background font-body text-foreground flex flex-col">
      <header className="h-16 border-b bg-white flex items-center justify-between px-8 shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-lg shadow-md">
            <Home className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-headline font-black tracking-tight text-primary">MyStudy <span className="text-accent">Canvas</span></h1>
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">Thiết kế góc học tập lý tưởng</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {!isLayoutLocked && (
              <Button 
                variant={isLocked ? "outline" : "default"} 
                size="sm" 
                onClick={toggleStructureLock}
                className={isLocked ? "border-primary text-primary" : "bg-primary hover:bg-primary/90"}
              >
                {isLocked ? (
                  <><Unlock className="w-4 h-4 mr-2" /> Sửa tường & Cửa</>
                ) : (
                  <><CheckCircle2 className="w-4 h-4 mr-2" /> Xong khung phòng</>
                )}
              </Button>
            )}
            
            {isLocked && (
              <Button 
                variant={isLayoutLocked ? "default" : "outline"} 
                size="sm" 
                onClick={toggleLayoutLock}
                className={isLayoutLocked ? "bg-green-600 hover:bg-green-700" : "border-accent text-accent-foreground"}
              >
                {isLayoutLocked ? (
                  <><Settings2 className="w-4 h-4 mr-2" /> Chỉnh sửa đồ vật</>
                ) : (
                  <><ShieldCheck className="w-4 h-4 mr-2" /> Hoàn tất thiết kế</>
                )}
              </Button>
            )}
          </div>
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
            points={points}
            lines={lines}
            objects={objects}
            openings={openings}
            onAddObject={(name) => {
              const startX = 200;
              const startY = 200;
              const newObj: RoomObject = {
                id: crypto.randomUUID(),
                name,
                x: startX,
                y: startY,
                width: 80,
                height: 60,
                color: `hsl(${Math.random() * 360}, 65%, 85%)`
              };
              setObjects([...objects, newObj]);
              setBackupObjects(null);
            }}
          />
        </aside>

        <section className="flex-1 p-8 bg-[#F0F1FB]/30 relative flex items-center justify-center overflow-hidden">
          <div className="w-full h-full flex flex-col items-center justify-center">
            <div className="mb-4 w-full max-w-5xl flex justify-between items-end">
              <div>
                <h2 className="text-lg font-headline font-bold mb-1 text-primary">
                  {isLayoutLocked ? "Không gian đã hoàn thiện" : isLocked ? "Bố trí nội thất phòng học" : "Phác thảo cấu trúc phòng"}
                </h2>
                <p className="text-sm text-muted-foreground italic">
                  {isLayoutLocked ? "Hãy xem đánh giá AI ở bảng bên phải" : isLocked ? "Kéo thả và thay đổi kích thước bàn, ghế, tủ..." : "Vẽ tường, đặt cửa chính và cửa sổ (cố định)"}
                </p>
              </div>
              <div className="flex gap-2">
                 <Badge className="bg-primary/10 text-primary border-primary/20">
                  {Math.round(zoom * 100)}%
                </Badge>
                {isLayoutLocked && (
                  <Badge className="bg-green-100 text-green-700 border-green-200">
                    Sẵn sàng tối ưu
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
                onUpdateObjects={(newObjs) => { setObjects(newObjs); setBackupObjects(null); }}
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
            onApplyOptimization={handleApplyOptimization}
            onRevertOptimization={handleRevertOptimization}
            hasBackup={!!backupObjects}
          />
        </aside>
      </main>
    </div>
  );
}
