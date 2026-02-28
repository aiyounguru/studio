"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tool } from '@/types/canvas';
import { 
  Eraser, 
  Trash2, 
  RefreshCw,
  PlusCircle,
  Link2,
  Box,
  Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface ToolboxProps {
  currentTool: Tool;
  onToolSelect: (tool: Tool) => void;
  onClear: () => void;
  isLocked: boolean;
  onAddObject: (name: string) => void;
}

export function Toolbox({ currentTool, onToolSelect, onClear, isLocked, onAddObject }: ToolboxProps) {
  const [objName, setObjName] = useState('');

  const wallTools = [
    { id: 'POINT' as Tool, icon: PlusCircle, label: 'Thêm điểm', desc: 'Nhấp vào lưới' },
    { id: 'LINE' as Tool, icon: Link2, label: 'Nối tường', desc: 'Chọn 2 điểm' },
    { id: 'DELETE_POINT' as Tool, icon: Eraser, label: 'Xóa điểm', desc: 'Nhấp để xóa' },
    { id: 'DELETE_LINE' as Tool, icon: Trash2, label: 'Xóa tường', desc: 'Nhấp vào đường' },
  ];

  const handleAddObj = (e: React.FormEvent) => {
    e.preventDefault();
    if (objName.trim()) {
      onAddObject(objName.trim());
      setObjName('');
    }
  };

  return (
    <div className="space-y-4">
      <Card className="w-full bg-white/80 backdrop-blur-sm border-primary/20">
        <CardHeader className="p-4">
          <CardTitle className="text-sm font-headline text-primary">
            {isLocked ? "Đồ vật & Nội thất" : "Cấu trúc phòng"}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 flex flex-col gap-2">
          {!isLocked ? (
            <>
              {wallTools.map((tool) => (
                <Button
                  key={tool.id}
                  variant={currentTool === tool.id ? 'default' : 'outline'}
                  className={cn(
                    "justify-start gap-3 h-12 w-full",
                    currentTool === tool.id ? "bg-primary text-primary-foreground shadow-lg" : "hover:border-primary/50"
                  )}
                  onClick={() => onToolSelect(tool.id)}
                >
                  <tool.icon className="w-5 h-5" />
                  <div className="flex flex-col items-start text-left">
                    <span className="text-xs font-bold leading-none">{tool.label}</span>
                    <span className="text-[10px] opacity-70 leading-tight">{tool.desc}</span>
                  </div>
                </Button>
              ))}
            </>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleAddObj} className="space-y-2">
                <div className="flex gap-2">
                  <Input 
                    placeholder="Tên đồ vật (vd: Bàn)" 
                    value={objName}
                    onChange={(e) => setObjName(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <Button type="submit" size="sm" className="bg-accent text-accent-foreground">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </form>
              
              <Button
                variant={currentTool === 'OBJECT_SELECT' ? 'default' : 'outline'}
                className={cn(
                  "justify-start gap-3 h-12 w-full",
                  currentTool === 'OBJECT_SELECT' ? "bg-primary text-primary-foreground" : ""
                )}
                onClick={() => onToolSelect('OBJECT_SELECT')}
              >
                <Box className="w-5 h-5" />
                <div className="flex flex-col items-start text-left">
                  <span className="text-xs font-bold leading-none">Di chuyển đồ vật</span>
                  <span className="text-[10px] opacity-70 leading-tight">Kéo thả trong phòng</span>
                </div>
              </Button>
            </div>
          )}
          
          <div className="pt-2 mt-2 border-t border-muted">
            <Button
              variant="destructive"
              className="w-full gap-2 h-10 bg-red-50 text-red-600 hover:bg-red-100 border-red-200"
              onClick={onClear}
            >
              <RefreshCw className="w-4 h-4" />
              Làm mới hoàn toàn
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
