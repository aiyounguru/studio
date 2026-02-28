"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Point, Line, Tool } from '@/types/canvas';
import { cn } from '@/lib/utils';

interface CanvasGridProps {
  points: Point[];
  lines: Line[];
  tool: Tool;
  onUpdate: (points: Point[], lines: Line[]) => void;
}

const GRID_SIZE = 40;

export function CanvasGrid({ points, lines, tool, onUpdate }: CanvasGridProps) {
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  const containerRef = useRef<SVGSVGElement>(null);

  const getSnappedCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.round((clientX - rect.left) / GRID_SIZE) * GRID_SIZE;
    const y = Math.round((clientY - rect.top) / GRID_SIZE) * GRID_SIZE;
    return { x, y };
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    const { x, y } = getSnappedCoords(e.clientX, e.clientY);

    if (tool === 'POINT') {
      const existingPointIndex = points.findIndex(p => p.x === x && p.y === y);
      if (existingPointIndex === -1) {
        const newPoint: Point = { x, y, id: crypto.randomUUID() };
        onUpdate([...points, newPoint], lines);
      }
    }
  };

  const handlePointClick = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    
    if (tool === 'DELETE_POINT') {
      const newPoints = points.filter((_, i) => i !== index);
      const newLines = lines.filter(l => l.start !== index && l.end !== index)
        .map(l => ({
          ...l,
          start: l.start > index ? l.start - 1 : l.start,
          end: l.end > index ? l.end - 1 : l.end,
        }));
      onUpdate(newPoints, newLines);
      setActivePointIndex(null);
    } else if (tool === 'LINE') {
      if (activePointIndex === null) {
        setActivePointIndex(index);
      } else if (activePointIndex === index) {
        setActivePointIndex(null);
      } else {
        // Create line
        const exists = lines.some(l => 
          (l.start === activePointIndex && l.end === index) || 
          (l.start === index && l.end === activePointIndex)
        );
        if (!exists) {
          const newLine: Line = { id: crypto.randomUUID(), start: activePointIndex, end: index };
          onUpdate(points, [...lines, newLine]);
        }
        setActivePointIndex(null);
      }
    }
  };

  const handleLineClick = (e: React.MouseEvent, lineId: string) => {
    e.stopPropagation();
    if (tool === 'DELETE_LINE') {
      onUpdate(points, lines.filter(l => l.id !== lineId));
    }
  };

  return (
    <div className="relative w-full h-[600px] bg-white rounded-xl shadow-inner border overflow-hidden cursor-crosshair">
      <svg
        ref={containerRef}
        width="100%"
        height="100%"
        className="canvas-grid"
        onClick={handleCanvasClick}
      >
        <defs>
          <pattern id="smallGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="hsl(var(--muted-foreground) / 0.1)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#smallGrid)" />

        {/* Lines */}
        {lines.map((line) => {
          const p1 = points[line.start];
          const p2 = points[line.end];
          if (!p1 || !p2) return null;
          return (
            <line
              key={line.id}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={tool === 'DELETE_LINE' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
              strokeWidth="4"
              strokeLinecap="round"
              className={cn(
                "transition-colors duration-200",
                tool === 'DELETE_LINE' ? "hover:stroke-destructive cursor-pointer" : ""
              )}
              onClick={(e) => handleLineClick(e, line.id)}
            />
          );
        })}

        {/* Points */}
        {points.map((point, index) => (
          <circle
            key={point.id}
            cx={point.x}
            cy={point.y}
            r={activePointIndex === index ? 8 : 6}
            fill={activePointIndex === index ? 'hsl(var(--accent))' : 'hsl(var(--primary))'}
            className={cn(
              "transition-all duration-200 cursor-pointer hover:scale-125",
              tool === 'DELETE_POINT' ? "hover:fill-destructive" : ""
            )}
            onClick={(e) => handlePointClick(e, index)}
          />
        ))}
      </svg>
      
      {tool === 'LINE' && activePointIndex !== null && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground px-4 py-1 rounded-full text-xs font-medium animate-bounce shadow-md">
          Chọn điểm tiếp theo để nối tường
        </div>
      )}
    </div>
  );
}