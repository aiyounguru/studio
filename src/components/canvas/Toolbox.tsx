"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tool, Point, Line, RoomObject, Opening } from '@/types/canvas';
import { 
  Eraser, 
  Trash2, 
  RefreshCw,
  PlusCircle,
  Link2,
  Box,
  Plus,
  ZoomIn,
  ZoomOut,
  XCircle,
  Square,
  DoorOpen,
  Hand,
  Scissors,
  Eye,
  Share2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';

interface ToolboxProps {
  currentTool: Tool;
  onToolSelect: (tool: Tool) => void;
  onClear: () => void;
  isLocked: boolean;
  isLayoutLocked: boolean;
  zoom: number;
  onZoomChange: (z: number) => void;
  onAddObject: (name: string) => void;
  points: Point[];
  lines: Line[];
  objects: RoomObject[];
  openings: Opening[];
}

export function Toolbox({ 
  currentTool, onToolSelect, onClear, isLocked, isLayoutLocked, zoom, onZoomChange, onAddObject,
  points, lines, objects, openings
}: ToolboxProps) {
  const [objName, setObjName] = useState('');
  const { toast } = useToast();

  const handleShare = () => {
    try {
      const state = {
        p: points,
        l: lines,
        o: objects,
        op: openings,
        lk: isLocked,
        llk: isLayoutLocked
      };
      // Mã hóa an toàn hơn
      const jsonString = JSON.stringify(state);
      const encoded = btoa(encodeURIComponent(jsonString));
      const url = `${window.location.origin}${window.location.pathname}?s=${encoded}`;
      
      navigator.clipboard.writeText(url);
      toast({
        title: "Đã tạo liên kết chia sẻ!",
        description: "Bản vẽ của bạn đã được gắn vào URL. Hãy gửi link này cho mọi người."
      });
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Lỗi chia sẻ",
        description: "Không thể mã hóa dữ liệu bản vẽ."
      });
    }
  };

  const wallTools = [
    { id: 'POINT' as Tool, icon: PlusCircle, label: 'Thêm điểm' },
    { id: 'LINE' as Tool, icon: Link2, label: 'Nối tường' },
    { id: 'WINDOW' as Tool, icon: Square, label: 'Cửa sổ' },
    { id: 'DOOR' as Tool, icon: DoorOpen, label: 'Cửa ra vào' },
    { id: 'DELETE_POINT' as Tool, icon: Scissors, label: 'Xóa điểm' },
    { id: 'DELETE_LINE' as Tool, icon: Eraser, label: 'Xóa tường' },
    { id: 'DELETE_OPENING' as Tool, icon: Trash2, label: 'Xóa ô cửa' },
  ];

  const handleAddObj = (e: React.FormEvent) => {
    e.preventDefault();
    if (objName.trim()) {
      onAddObject(objName.trim());
      setObjName('');
      onToolSelect('OBJECT_SELECT');
    }
  };

  const handleZoom = (type: 'in' | 'out' | 'reset') => {
    if (type === 'in') onZoomChange(Math.min(zoom + 0.1, 3));
    if (type === 'out') onZoomChange(Math.max(zoom - 0.1, 0.5));
    if (type === 'reset') onZoomChange(1);
  };

  return (
    <div className="space-y-4">
      <Card className="w-full bg-white border-primary/20 shadow-sm">
        <CardContent className="p-3 flex items-center justify-between gap-2">
          <Button 
            variant={currentTool === 'PAN' ? 'default' : 'outline'} 
            size="icon" 
            className={cn("h-8 w-8", currentTool === 'PAN' && "bg-primary text-primary-foreground")} 
            onClick={() => onToolSelect(currentTool === 'PAN' ? (isLayoutLocked ? 'VIEW_ONLY' : isLocked ? 'OBJECT_SELECT' : 'POINT') : 'PAN')} 
            title="Di chuyển màn hình (Pan)"
          >
            <Hand className="w-4 h-4" />
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleZoom('out')} title="Thu nhỏ">
            <ZoomOut className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 text-xs font-bold px-1" onClick={() => handleZoom('reset')}>
            {Math.round(zoom * 100)}%
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleZoom('in')} title="Phóng to">
            <ZoomIn className="w-4 h-4" />
          </Button>
        </CardContent>
      </Card>

      <Card className="w-full bg-white border-primary/20 shadow-md">
        <CardHeader className="p-4 bg-primary/5 border-b">
          <CardTitle className="text-sm font-headline text-primary flex items-center gap-2">
            {isLayoutLocked ? <Eye className="w-4 h-4" /> : isLocked ? <Box className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            {isLayoutLocked ? "Đã khóa thiết kế" : isLocked ? "Đồ vật & Nội thất" : "Cấu trúc phòng"}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 flex flex-col gap-3">
          {isLayoutLocked ? (
            <div className="text-center py-6">
              <p className="text-xs text-muted-foreground italic leading-relaxed">
                Thiết kế đã được khóa hoàn toàn.
              </p>
            </div>
          ) : !isLocked ? (
            <div className="grid grid-cols-1 gap-2">
              {wallTools.map((tool) => (
                <Button
                  key={tool.id}
                  variant={currentTool === tool.id ? 'default' : 'outline'}
                  disabled={currentTool === 'PAN'}
                  className={cn("justify-start gap-3 h-10 w-full", currentTool === tool.id && "bg-primary text-primary-foreground")}
                  onClick={() => onToolSelect(tool.id)}
                >
                  <tool.icon className="w-4 h-4" />
                  <span className="text-[11px] font-bold">{tool.label}</span>
                </Button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleAddObj} className="space-y-2">
                <div className="flex gap-2">
                  <Input 
                    placeholder="Tên đồ vật..." 
                    value={objName}
                    disabled={currentTool === 'PAN'}
                    onChange={(e) => setObjName(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <Button type="submit" size="sm" disabled={currentTool === 'PAN' || !objName.trim()} className="bg-accent text-accent-foreground shrink-0">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </form>
              
              <div className="grid grid-cols-1 gap-2">
                <Button
                  variant={currentTool === 'OBJECT_SELECT' ? 'default' : 'outline'}
                  disabled={currentTool === 'PAN'}
                  className={cn("justify-start gap-3 h-12 w-full", currentTool === 'OBJECT_SELECT' && "bg-primary text-primary-foreground")}
                  onClick={() => onToolSelect('OBJECT_SELECT')}
                >
                  <Box className="w-5 h-5" />
                  <div className="flex flex-col items-start text-left">
                    <span className="text-xs font-bold leading-none">Di chuyển & Sửa</span>
                    <span className="text-[10px] opacity-70 leading-tight">Kéo để dời hoặc dãn</span>
                  </div>
                </Button>

                <Button
                  variant={currentTool === 'DELETE_OBJECT' ? 'destructive' : 'outline'}
                  disabled={currentTool === 'PAN'}
                  className={cn("justify-start gap-3 h-12 w-full", currentTool === 'DELETE_OBJECT' ? "bg-destructive text-destructive-foreground" : "text-destructive hover:bg-destructive/5")}
                  onClick={() => onToolSelect(currentTool === 'DELETE_OBJECT' ? 'OBJECT_SELECT' : 'DELETE_OBJECT')}
                >
                  <XCircle className="w-5 h-5" />
                  <div className="flex flex-col items-start text-left">
                    <span className="text-xs font-bold leading-none">Xóa đồ vật</span>
                    <span className="text-[10px] opacity-70 leading-tight">Nhấp vào vật để xóa</span>
                  </div>
                </Button>
              </div>
            </div>
          )}
          
          <Separator className="my-2" />
          
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="gap-2 h-10 text-xs font-bold border-primary text-primary hover:bg-primary/5 shadow-sm"
              onClick={handleShare}
            >
              <Share2 className="w-4 h-4" />
              Chia sẻ Link
            </Button>
            <Button
              variant="ghost"
              className="gap-2 h-10 text-muted-foreground hover:text-destructive hover:bg-destructive/5"
              onClick={onClear}
            >
              <RefreshCw className="w-4 h-4" />
              Làm mới
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}