"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Point, Line, Tool, RoomObject } from '@/types/canvas';
import { cn } from '@/lib/utils';

interface CanvasGridProps {
  points: Point[];
  lines: Line[];
  objects: RoomObject[];
  tool: Tool;
  isLocked: boolean;
  onUpdate: (points: Point[], lines: Line[]) => void;
  onUpdateObjects: (objects: RoomObject[]) => void;
}

const GRID_SIZE = 40;

export function CanvasGrid({ points, lines, objects, tool, isLocked, onUpdate, onUpdateObjects }: CanvasGridProps) {
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  const [draggingObjectId, setDraggingObjectId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<SVGSVGElement>(null);

  const getSnappedCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.round((clientX - rect.left) / GRID_SIZE) * GRID_SIZE;
    const y = Math.round((clientY - rect.top) / GRID_SIZE) * GRID_SIZE;
    return { x, y };
  };

  const getExactCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  // Calculate room boundaries based on walls
  const getRoomBounds = () => {
    if (points.length === 0) return { minX: 0, minY: 0, maxX: 2000, maxY: 2000 };
    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);
    return {
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs),
      maxY: Math.max(...ys)
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (isLocked && tool === 'OBJECT_SELECT') {
      const { x, y } = getExactCoords(e.clientX, e.clientY);
      // Check if clicked on an object (from top to bottom)
      const clickedObj = [...objects].reverse().find(obj => 
        x >= obj.x && x <= obj.x + obj.width && 
        y >= obj.y && y <= obj.y + obj.height
      );

      if (clickedObj) {
        setDraggingObjectId(clickedObj.id);
        setDragOffset({ x: x - clickedObj.x, y: y - clickedObj.y });
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (draggingObjectId) {
      const { x, y } = getExactCoords(e.clientX, e.clientY);
      const bounds = getRoomBounds();
      
      onUpdateObjects(objects.map(obj => {
        if (obj.id === draggingObjectId) {
          let newX = x - dragOffset.x;
          let newY = y - dragOffset.y;

          // Constraints: stay within room bounds
          newX = Math.max(bounds.minX, Math.min(bounds.maxX - obj.width, newX));
          newY = Math.max(bounds.minY, Math.min(bounds.maxY - obj.height, newY));

          return { ...obj, x: newX, y: newY };
        }
        return obj;
      }));
    }
  };

  const handleCanvasMouseUp = () => {
    setDraggingObjectId(null);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (isLocked) return;
    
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
    if (isLocked) return;
    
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
    if (isLocked) return;
    if (tool === 'DELETE_LINE') {
      onUpdate(points, lines.filter(l => l.id !== lineId));
    }
  };

  const deleteObject = (id: string) => {
    if (confirm("Xóa đồ vật này?")) {
      onUpdateObjects(objects.filter(o => o.id !== id));
    }
  };

  return (
    <div className={cn(
      "relative w-full h-[600px] bg-white rounded-xl shadow-inner border overflow-hidden",
      isLocked ? "cursor-default" : "cursor-crosshair"
    )}>
      <svg
        ref={containerRef}
        width="100%"
        height="100%"
        className="canvas-grid"
        onClick={handleCanvasClick}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onMouseLeave={handleCanvasMouseUp}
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
              stroke={!isLocked && tool === 'DELETE_LINE' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
              strokeWidth="6"
              strokeLinecap="round"
              className={cn(
                "transition-colors duration-200",
                !isLocked && tool === 'DELETE_LINE' ? "hover:stroke-destructive cursor-pointer" : ""
              )}
              onClick={(e) => handleLineClick(e, line.id)}
            />
          );
        })}

        {/* Room Objects */}
        {objects.map((obj) => (
          <g key={obj.id} className={cn("group select-none", isLocked ? "cursor-move" : "")}>
            <rect
              x={obj.x}
              y={obj.y}
              width={obj.width}
              height={obj.height}
              fill={obj.color}
              stroke="hsl(var(--primary))"
              strokeWidth="2"
              rx="4"
              className="drop-shadow-sm group-hover:brightness-95 transition-all"
            />
            <text
              x={obj.x + obj.width / 2}
              y={obj.y + obj.height / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[10px] font-bold fill-primary pointer-events-none uppercase tracking-tighter"
            >
              {obj.name}
            </text>
            {isLocked && (
              <circle
                cx={obj.x + obj.width}
                cy={obj.y}
                r="6"
                fill="hsl(var(--destructive))"
                className="opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity"
                onClick={(e) => { e.stopPropagation(); deleteObject(obj.id); }}
              />
            )}
          </g>
        ))}

        {/* Points - FIXED HOVER SHAKING */}
        {!isLocked && points.map((point, index) => (
          <g key={point.id} className="cursor-pointer" onClick={(e) => handlePointClick(e, index)}>
            {/* Larger transparent hit area to prevent shaking */}
            <circle
              cx={point.x}
              cy={point.y}
              r="15"
              fill="transparent"
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={activePointIndex === index ? 8 : 6}
              fill={activePointIndex === index ? 'hsl(var(--accent))' : 'hsl(var(--primary))'}
              className={cn(
                "transition-colors duration-200",
                tool === 'DELETE_POINT' ? "hover:fill-destructive" : "hover:fill-accent"
              )}
            />
          </g>
        ))}
      </svg>
      
      {!isLocked && tool === 'LINE' && activePointIndex !== null && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground px-4 py-1 rounded-full text-xs font-medium animate-bounce shadow-md">
          Chọn điểm tiếp theo để nối tường
        </div>
      )}

      {isLocked && objects.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-white/80 backdrop-blur-sm p-4 rounded-lg border border-dashed border-primary/40 text-sm text-muted-foreground">
            Sử dụng bảng công cụ bên trái để thêm đồ vật vào phòng
          </div>
        </div>
      )}
    </div>
  );
}
