"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Point, Line, Tool, RoomObject, Opening } from '@/types/canvas';
import { cn } from '@/lib/utils';

interface CanvasGridProps {
  points: Point[];
  lines: Line[];
  objects: RoomObject[];
  openings: Opening[];
  tool: Tool;
  isLocked: boolean;
  zoom: number;
  viewOffset: { x: number, y: number };
  onViewOffsetChange: (offset: { x: number, y: number }) => void;
  onUpdate: (points: Point[], lines: Line[]) => void;
  onUpdateObjects: (objects: RoomObject[]) => void;
  onUpdateOpenings: (openings: Opening[]) => void;
}

const GRID_SIZE = 40;

export function CanvasGrid({ 
  points, lines, objects, openings, tool, isLocked, zoom, viewOffset,
  onViewOffsetChange, onUpdate, onUpdateObjects, onUpdateOpenings 
}: CanvasGridProps) {
  const [draggingObjectId, setDraggingObjectId] = useState<string | null>(null);
  const [resizingObjectId, setResizingObjectId] = useState<string | null>(null);
  const [panning, setPanning] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [drawingOpening, setDrawingOpening] = useState<{ startX: number, startY: number, endX: number, endY: number } | null>(null);
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  const containerRef = useRef<SVGSVGElement>(null);

  const getExactCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return { 
      x: (clientX - rect.left) / zoom - viewOffset.x, 
      y: (clientY - rect.top) / zoom - viewOffset.y 
    };
  };

  const getSnappedCoords = (clientX: number, clientY: number) => {
    const coords = getExactCoords(clientX, clientY);
    return {
      x: Math.round(coords.x / GRID_SIZE) * GRID_SIZE,
      y: Math.round(coords.y / GRID_SIZE) * GRID_SIZE
    };
  };

  const getRoomBounds = () => {
    if (points.length === 0) return { minX: 0, minY: 0, maxX: 2000, maxY: 1500 };
    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);
    return {
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs),
      maxY: Math.max(...ys)
    };
  };

  const isOverlap = (rect1: {x: number, y: number, w: number, h: number}, rect2: {x: number, y: number, w: number, h: number}) => {
    return !(rect1.x + rect1.w <= rect2.x || 
             rect1.x >= rect2.x + rect2.w || 
             rect1.y + rect1.h <= rect2.y || 
             rect1.y >= rect2.y + rect2.h);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    const { x, y } = getExactCoords(e.clientX, e.clientY);

    // Pan Tool logic
    if (tool === 'PAN' || e.button === 1) {
      setPanning(true);
      setDragOffset({ x: e.clientX, y: e.clientY });
      return;
    }

    if (isLocked) {
      const clickedObj = [...objects].reverse().find(obj => 
        x >= obj.x && x <= obj.x + obj.width && 
        y >= obj.y && y <= obj.y + obj.height
      );

      if (clickedObj) {
        if (tool === 'DELETE_OBJECT') {
          onUpdateObjects(objects.filter(o => o.id !== clickedObj.id));
          return;
        }

        const handleSize = 20 / zoom;
        const isResizeHandle = x >= (clickedObj.x + clickedObj.width - handleSize) && 
                               y >= (clickedObj.y + clickedObj.height - handleSize);

        if (isResizeHandle) {
          setResizingObjectId(clickedObj.id);
        } else if (tool === 'OBJECT_SELECT') {
          setDraggingObjectId(clickedObj.id);
          setDragOffset({ x: x - clickedObj.x, y: y - clickedObj.y });
        }
      }
    } else {
      if (tool === 'WINDOW' || tool === 'DOOR') {
        const snapped = getSnappedCoords(e.clientX, e.clientY);
        setDrawingOpening({ startX: snapped.x, startY: snapped.y, endX: snapped.x, endY: snapped.y });
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (panning) {
      const dx = (e.clientX - dragOffset.x) / zoom;
      const dy = (e.clientY - dragOffset.y) / zoom;
      onViewOffsetChange({ x: viewOffset.x + dx, y: viewOffset.y + dy });
      setDragOffset({ x: e.clientX, y: e.clientY });
      return;
    }

    if (draggingObjectId) {
      const { x, y } = getExactCoords(e.clientX, e.clientY);
      const bounds = getRoomBounds();
      
      onUpdateObjects(objects.map(obj => {
        if (obj.id === draggingObjectId) {
          let newX = x - dragOffset.x;
          let newY = y - dragOffset.y;

          // Wall Constraints (Enhanced to prevent "leak" at corners)
          // We add a small buffer (1px) to ensure objects stay strictly inside
          newX = Math.max(bounds.minX + 1, Math.min(bounds.maxX - obj.width - 1, newX));
          newY = Math.max(bounds.minY + 1, Math.min(bounds.maxY - obj.height - 1, newY));

          // Object Collision
          const otherObjects = objects.filter(o => o.id !== draggingObjectId);
          const currentRect = { x: newX, y: newY, w: obj.width, h: obj.height };
          const hasCollision = otherObjects.some(other => 
            isOverlap(currentRect, { x: other.x, y: other.y, w: other.width, h: other.height })
          );

          if (hasCollision) return obj;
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
          newWidth = Math.min(newWidth, bounds.maxX - obj.x - 1);
          newHeight = Math.min(newHeight, bounds.maxY - obj.y - 1);

          // Object Collision during resize
          const otherObjects = objects.filter(o => o.id !== resizingObjectId);
          const currentRect = { x: obj.x, y: obj.y, w: newWidth, h: newHeight };
          const hasCollision = otherObjects.some(other => 
            isOverlap(currentRect, { x: other.x, y: other.y, w: other.width, h: other.height })
          );

          if (hasCollision) return obj;
          return { ...obj, width: newWidth, height: newHeight };
        }
        return obj;
      }));
    } else if (drawingOpening) {
      const snapped = getSnappedCoords(e.clientX, e.clientY);
      setDrawingOpening({ ...drawingOpening, endX: snapped.x, endY: snapped.y });
    }
  };

  const handleCanvasMouseUp = () => {
    if (drawingOpening && (tool === 'WINDOW' || tool === 'DOOR')) {
      const length = Math.sqrt(Math.pow(drawingOpening.endX - drawingOpening.startX, 2) + Math.pow(drawingOpening.endY - drawingOpening.startY, 2));
      if (length > 10) {
        onUpdateOpenings([...openings, {
          id: crypto.randomUUID(),
          type: tool as any,
          startX: drawingOpening.startX,
          startY: drawingOpening.startY,
          endX: drawingOpening.endX,
          endY: drawingOpening.endY
        }]);
      }
    }
    setDraggingObjectId(null);
    setResizingObjectId(null);
    setPanning(false);
    setDrawingOpening(null);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (isLocked || panning || tool === 'PAN') return;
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
    if (isLocked || tool === 'PAN') return;
    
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
        className={cn("canvas-grid origin-top-left bg-white transition-cursor duration-75", tool === 'PAN' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair')}
        style={{ transform: `scale(${zoom}) translate(${viewOffset.x}px, ${viewOffset.y}px)` }}
        onClick={handleCanvasClick}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onMouseLeave={handleCanvasMouseUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <defs>
          <pattern id="smallGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="hsl(var(--muted-foreground) / 0.1)" strokeWidth="0.5" />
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
              stroke="hsl(var(--primary))"
              strokeWidth="6"
              strokeLinecap="round"
              className={cn("transition-colors", !isLocked && tool === 'DELETE_LINE' ? "hover:stroke-destructive cursor-pointer" : "")}
              onClick={(e) => { e.stopPropagation(); if (tool === 'DELETE_LINE') onUpdate(points, lines.filter(l => l.id !== line.id)); }}
            />
          );
        })}

        {/* Openings (Windows/Doors) */}
        {openings.map((opening) => (
          <line
            key={opening.id}
            x1={opening.startX}
            y1={opening.startY}
            x2={opening.endX}
            y2={opening.endY}
            stroke={opening.type === 'WINDOW' ? '#22d3ee' : '#78350f'}
            strokeWidth="10"
            strokeLinecap="butt"
            className={cn("cursor-pointer", tool === 'DELETE_OPENING' ? 'hover:stroke-destructive' : '')}
            onClick={(e) => { e.stopPropagation(); if (tool === 'DELETE_OPENING') onUpdateOpenings(openings.filter(o => o.id !== opening.id)); }}
          />
        ))}

        {/* Drawing Preview for Opening */}
        {drawingOpening && (
           <line
           x1={drawingOpening.startX}
           y1={drawingOpening.startY}
           x2={drawingOpening.endX}
           y2={drawingOpening.endY}
           stroke={tool === 'WINDOW' ? '#22d3ee' : '#78350f'}
           strokeWidth="8"
           strokeDasharray="5,5"
         />
        )}

        {/* Objects */}
        {objects.map((obj) => (
          <g 
            key={obj.id} 
            transform={`translate(${obj.x}, ${obj.y})`}
            className={cn(
              "select-none", 
              isLocked && tool === 'OBJECT_SELECT' ? "cursor-move" : isLocked && tool === 'DELETE_OBJECT' ? "cursor-pointer hover:opacity-70" : ""
            )}
          >
            <rect
              x="0"
              y="0"
              width={obj.width}
              height={obj.height}
              fill={obj.color}
              stroke="hsl(var(--primary))"
              strokeWidth="2"
              rx="6"
              className="drop-shadow-md"
            />
            <text
              x={obj.width / 2}
              y={obj.height / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[12px] font-bold fill-primary pointer-events-none uppercase tracking-tight"
            >
              {obj.name}
            </text>
            
            {/* Resize handle */}
            {isLocked && tool === 'OBJECT_SELECT' && (
              <circle
                cx={obj.width}
                cy={obj.height}
                r={8 / zoom}
                fill="hsl(var(--primary))"
                className="cursor-nwse-resize hover:fill-accent transition-colors"
              />
            )}
          </g>
        ))}

        {/* Build mode points */}
        {!isLocked && points.map((point, index) => (
          <g key={point.id} className="cursor-pointer" onClick={(e) => handlePointClick(e, index)}>
            {/* Larger transparent area for easier interaction without jitter */}
            <circle cx={point.x} cy={point.y} r={15 / zoom} fill="transparent" />
            <circle
              cx={point.x}
              cy={point.y}
              r={6 / zoom}
              fill={activePointIndex === index ? 'hsl(var(--accent))' : 'hsl(var(--primary))'}
              className={cn(tool === 'DELETE_POINT' ? "hover:fill-destructive" : "hover:fill-accent")}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}