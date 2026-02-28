"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Tool } from '@/types/canvas';
import { 
  MousePointer2, 
  PenTool, 
  Eraser, 
  Trash2, 
  RefreshCw,
  PlusCircle,
  Link2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface ToolboxProps {
  currentTool: Tool;
  onToolSelect: (tool: Tool) => void;
  onClear: () => void;
}

export function Toolbox({ currentTool, onToolSelect, onClear }: ToolboxProps) {
  const tools = [
    { id: 'POINT' as Tool, icon: PlusCircle, label: 'Thêm điểm', desc: 'Nhấp vào giao điểm lưới' },
    { id: 'LINE' as Tool, icon: Link2, label: 'Nối tường', desc: 'Chọn 2 điểm liên tiếp' },
    { id: 'DELETE_POINT' as Tool, icon: Eraser, label: 'Xóa điểm', desc: 'Nhấp vào điểm để xóa' },
    { id: 'DELETE_LINE' as Tool, icon: Trash2, label: 'Xóa tường', desc: 'Nhấp vào đường kẻ' },
  ];

  return (
    <Card className="w-full bg-white/80 backdrop-blur-sm border-primary/20">
      <CardHeader className="p-4">
        <CardTitle className="text-sm font-headline text-primary">Công cụ vẽ</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0 flex flex-col gap-2">
        {tools.map((tool) => (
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
        
        <div className="pt-2 mt-2 border-t border-muted">
          <Button
            variant="destructive"
            className="w-full gap-2 h-10"
            onClick={onClear}
          >
            <RefreshCw className="w-4 h-4" />
            Xóa tất cả
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}