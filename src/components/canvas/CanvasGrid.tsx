"use client";

import React, { useState, useRef } from 'react';
import { Point, Line, Tool, RoomObject } from '@/types/canvas';
import { cn } from '@/lib/utils';

interface CanvasGridProps {
  points: Point[];
  lines: Line[];
  objects: RoomObject[];
  tool: Tool;
  isLocked: boolean;
  zoom: number;
  onUpdate: (points: Point[], lines: Line[]) => void;
  onUpdateObjects: (objects: RoomObject[]) => void;
}

const GRID_SIZE = 40;

export function CanvasGrid({ points, lines, objects, tool, isLocked, zoom, onUpdate, onUpdateObjects }: CanvasGridProps) {
  const [draggingObjectId, setDraggingObjectId] = useState<string | null>(null);
  const [resizingObjectId, setResizingObjectId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  const containerRef = useRef<SVGSVGElement>(null);

  const getSnappedCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.round(((clientX - rect.left) / zoom) / GRID_SIZE) * GRID_SIZE;
    const y = Math.round(((clientY - rect.top) / zoom) / GRID_SIZE) * GRID_SIZE;
    return { x, y };
  };

  const getExactCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return { 
      x: (clientX - rect.left) / zoom, 
      y: (clientY - rect.top) / zoom 
    };
  };

  const getRoomBounds = () => {
    if (points.length === 0) return { minX: 0, minY: 0, maxX: 3000, maxY: 3000 };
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
    if (!isLocked) return;
    
    const { x, y } = getExactCoords(e.clientX, e.clientY);
    
    // Check if clicked on an object (from top to bottom)
    const clickedObj = [...objects].reverse().find(obj => 
      x >= obj.x && x <= obj.x + obj.width && 
      y >= obj.y && y <= obj.y + obj.height
    );

    if (clickedObj) {
      if (tool === 'DELETE_OBJECT') {
        onUpdateObjects(objects.filter(o => o.id !== clickedObj.id));
        return;
      }

      // Check if clicked on resize handle (bottom-right area)
      const handleSize = 15;
      const isResizeHandle = x >= (clickedObj.x + clickedObj.width - handleSize) && 
                             y >= (clickedObj.y + clickedObj.height - handleSize);

      if (isResizeHandle) {
        setResizingObjectId(clickedObj.id);
      } else if (tool === 'OBJECT_SELECT') {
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

          // Constraints
          newX = Math.max(bounds.minX, Math.min(bounds.maxX - obj.width, newX));
          newY = Math.max(bounds.minY, Math.min(bounds.maxY - obj.height, newY));

          return { ...obj, x: newX, y: newY };
        }
        return obj;
      }));
    } else if (resizingObjectId) {
      const { x, y } = getExactCoords(e.clientX, e.clientY);
      const bounds = getRoomBounds();

      onUpdateObjects(objects.map(obj => {
        if (obj.id === resizingObjectId) {
          let newWidth = Math.max(40, x - obj.x);
          let newHeight = Math.max(40, y - obj.y);

          // Constraints
          newWidth = Math.min(newWidth, bounds.maxX - obj.x);
          newHeight = Math.min(newHeight, bounds.maxY - obj.y);

          return { ...obj, width: newWidth, height: newHeight };
        }
        return obj;
      }));
    }
  };

  const handleCanvasMouseUp = () => {
    setDraggingObjectId(null);
    setResizingObjectId(null);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (isLocked) return;
    const { x, y } = getSnappedCoords(e.clientX, e.clientY);

    if (tool === 'POINT') {
      const existingPointIndex = points.findIndex(p => p.x === x && p.y === y);
      if (existingPointIndex === -1) {
        onUpdate([...points, { x, y, id: crypto.randomUUID() }], lines);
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
          onUpdate(points, [...lines, { id: crypto.randomUUID(), start: activePointIndex, end: index }]);
        }
        setActivePointIndex(null);
      }
    }
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-white rounded-xl">
      <svg
        ref={containerRef}
        width="2000"
        height="1500"
        className="canvas-grid origin-top-left"
        style={{ transform: `scale(${zoom})`, transition: draggingObjectId || resizingObjectId ? 'none' : 'transform 0.1s ease-out' }}
        onClick={handleCanvasClick}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onMouseLeave={handleCanvasMouseUp}
      >
        <defs>
          <pattern id="smallGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="hsl(var(--muted-foreground) / 0.15)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#smallGrid)" />

        {/* Walls */}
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
              className={cn("transition-colors", !isLocked && tool === 'DELETE_LINE' ? "hover:stroke-destructive cursor-pointer" : "")}
              onClick={(e) => { e.stopPropagation(); if (tool === 'DELETE_LINE') onUpdate(points, lines.filter(l => l.id !== line.id)); }}
            />
          );
        })}

        {/* Objects */}
        {objects.map((obj) => (
          <g 
            key={obj.id} 
            className={cn(
              "select-none transition-transform", 
              isLocked && tool === 'OBJECT_SELECT' ? "cursor-move" : isLocked && tool === 'DELETE_OBJECT' ? "cursor-pointer hover:opacity-70" : ""
            )}
          >
            <rect
              x={obj.x}
              y={obj.y}
              width={obj.width}
              height={obj.height}
              fill={obj.color}
              stroke="hsl(var(--primary))"
              strokeWidth="2"
              rx="6"
              className="drop-shadow-md"
            />
            <text
              x={obj.x + obj.width / 2}
              y={obj.y + obj.height / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[12px] font-bold fill-primary pointer-events-none uppercase"
            >
              {obj.name}
            </text>
            
            {/* Resize handle */}
            {isLocked && tool === 'OBJECT_SELECT' && (
              <circle
                cx={obj.x + obj.width}
                cy={obj.y + obj.height}
                r="6"
                fill="hsl(var(--primary))"
                className="cursor-nwse-resize hover:fill-accent transition-colors"
              />
            )}
          </g>
        ))}

        {/* Build mode points */}
        {!isLocked && points.map((point, index) => (
          <g key={point.id} className="cursor-pointer" onClick={(e) => handlePointClick(e, index)}>
            <circle cx={point.x} cy={point.y} r="15" fill="transparent" />
            <circle
              cx={point.x}
              cy={point.y}
              r={activePointIndex === index ? 8 : 6}
              fill={activePointIndex === index ? 'hsl(var(--accent))' : 'hsl(var(--primary))'}
              className={cn(tool === 'DELETE_POINT' ? "hover:fill-destructive" : "hover:fill-accent")}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
