import { Point, Line, Opening, RoomObject, OptimizationGoal } from "@/types/canvas";

export interface LayoutAnalysis {
  numWalls: number;
  numWindows: number;
  numDoors: number;
  numFurniture: number;
  isRoomClosed: boolean;
  furnitureDensity: number;
  hasObstructions: string[];
  totalArea: number;
}

/**
 * Thuật toán Ray Casting để kiểm tra điểm có nằm trong đa giác không.
 */
export function isPointInPolygon(x: number, y: number, points: Point[], lines: Line[]): boolean {
  if (points.length < 3 || lines.length < 3) return true;
  
  let inside = false;
  for (const line of lines) {
    const p1 = points[line.start];
    const p2 = points[line.end];
    if (!p1 || !p2) continue;

    const intersect = ((p1.y > y) !== (p2.y > y)) &&
      (x < (p2.x - p1.x) * (y - p1.y) / (p2.y - p1.y) + p1.x);
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Kiểm tra xem toàn bộ hình chữ nhật của đồ vật có nằm hoàn toàn trong phòng không.
 * Kiểm tra 4 góc và điểm trung tâm + các điểm giữa cạnh để đảm bảo độ chính xác cao nhất.
 */
export function isObjectInsideRoom(rect: {x: number, y: number, w: number, h: number}, points: Point[], lines: Line[]): boolean {
  if (points.length < 3 || lines.length < 3) return true;

  const padding = 1; 
  const testPoints = [
    { x: rect.x + padding, y: rect.y + padding }, // Top-left
    { x: rect.x + rect.w - padding, y: rect.y + padding }, // Top-right
    { x: rect.x + padding, y: rect.y + rect.h - padding }, // Bottom-left
    { x: rect.x + rect.w - padding, y: rect.y + rect.h - padding }, // Bottom-right
    { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 }, // Center
    { x: rect.x + rect.w / 2, y: rect.y + padding }, // Mid-top
    { x: rect.x + rect.w / 2, y: rect.y + rect.h - padding }, // Mid-bottom
    { x: rect.x + padding, y: rect.y + rect.h / 2 }, // Mid-left
    { x: rect.x + rect.w - padding, y: rect.y + rect.h / 2 }  // Mid-right
  ];

  return testPoints.every(p => isPointInPolygon(p.x, p.y, points, lines));
}

export function analyzeLayout(
  points: Point[],
  lines: Line[],
  openings: Opening[],
  objects: RoomObject[]
): LayoutAnalysis {
  const numWalls = lines.length;
  const numWindows = openings.filter(o => o.type === 'WINDOW').length;
  const numDoors = openings.filter(o => o.type === 'DOOR').length;
  const numFurniture = objects.length;

  if (points.length === 0) {
    return {
      numWalls, numWindows, numDoors, numFurniture,
      isRoomClosed: false, furnitureDensity: 0, hasObstructions: [], totalArea: 1
    };
  }

  const xCoords = points.map(p => p.x);
  const yCoords = points.map(p => p.y);
  const minX = Math.min(...xCoords);
  const maxX = Math.max(...xCoords);
  const minY = Math.min(...yCoords);
  const maxY = Math.max(...yCoords);
  const width = maxX - minX;
  const height = maxY - minY;
  const totalArea = (width * height) || 1;

  const furnitureDensity = (numFurniture * 10000) / totalArea;

  const obstructions: string[] = [];
  openings.forEach(op => {
    objects.forEach(obj => {
      const midOpX = (op.startX + op.endX) / 2;
      const midOpY = (op.startY + op.endY) / 2;
      const dist = Math.sqrt(Math.pow(obj.x + obj.width/2 - midOpX, 2) + Math.pow(obj.y + obj.height/2 - midOpY, 2));
      
      if (dist < 60) {
        obstructions.push(`Đồ vật "${obj.name}" đang chắn lối đi ${op.type === 'DOOR' ? 'Cửa chính' : 'Cửa sổ'}.`);
      }
    });
  });

  return {
    numWalls,
    numWindows,
    numDoors,
    numFurniture,
    isRoomClosed: numWalls >= 3,
    furnitureDensity,
    hasObstructions: [...new Set(obstructions)],
    totalArea
  };
}

export function generateLayoutDescription(
  points: Point[], 
  lines: Line[], 
  openings: Opening[], 
  objects: RoomObject[]
): string {
  if (points.length === 0) return "Phòng trống.";
  const objectsText = objects.map(obj => `"${obj.name}" tại [${Math.round(obj.x)}, ${Math.round(obj.y)}]`).join(", ");
  const openingsText = openings.map(o => `${o.type === 'WINDOW' ? 'Cửa sổ' : 'Cửa chính'} tại [${o.startX}, ${o.startY}]`).join(", ");
  return `Phòng học cá nhân. Cấu trúc cố định: ${openingsText}. Nội thất: ${objectsText}.`;
}

export function calculateOptimizedLayout(
  points: Point[],
  lines: Line[],
  openings: Opening[],
  objects: RoomObject[],
  goal: OptimizationGoal
): RoomObject[] {
  if (points.length === 0 || lines.length < 3) return objects;

  const xCoords = points.map(p => p.x);
  const yCoords = points.map(p => p.y);
  const minX = Math.min(...xCoords);
  const maxX = Math.max(...xCoords);
  const minY = Math.min(...yCoords);
  const maxY = Math.max(...yCoords);

  const windows = openings.filter(o => o.type === 'WINDOW');
  const doors = openings.filter(o => o.type === 'DOOR');

  const optimizedObjects: RoomObject[] = [];

  const isOverlapping = (rect1: any, rect2: any) => {
    const margin = 5;
    return !(rect1.x + rect1.width + margin <= rect2.x || 
             rect1.x >= rect2.x + rect2.width + margin || 
             rect1.y + rect1.height + margin <= rect2.y || 
             rect1.y >= rect2.y + rect2.height + margin);
  };

  const sortedToProcess = [...objects].sort((a, b) => {
    if (a.name.toLowerCase().includes('bàn')) return -1;
    if (a.name.toLowerCase().includes('ghế')) return 0;
    return 1;
  });

  for (const obj of sortedToProcess) {
    let targetX = obj.x;
    let targetY = obj.y;

    if (goal === 'LIGHTING' && windows.length > 0) {
      if (obj.name.toLowerCase().includes('bàn')) {
        targetX = (windows[0].startX + windows[0].endX) / 2 - obj.width / 2;
        targetY = (windows[0].startY + windows[0].endY) / 2 - obj.height / 2;
      }
    } else if (goal === 'LEARNING' && doors.length > 0) {
      const doorX = (doors[0].startX + doors[0].endX) / 2;
      targetX = doorX > (minX + maxX) / 2 ? minX + 40 : maxX - obj.width - 40;
      targetY = minY + 40;
    } else if (goal === 'REST') {
      targetX = minX + 40;
      targetY = maxY - obj.height - 40;
    }

    let found = false;
    let radius = 0;
    const maxRadius = 800;
    const step = 15;

    while (!found && radius < maxRadius) {
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 12) {
        let checkX = targetX + Math.cos(angle) * radius;
        let checkY = targetY + Math.sin(angle) * radius;

        checkX = Math.round(checkX / 10) * 10;
        checkY = Math.round(checkY / 10) * 10;

        const currentRect = { x: checkX, y: checkY, w: obj.width, h: obj.height };
        
        if (isObjectInsideRoom(currentRect, points, lines)) {
          const collision = optimizedObjects.some(other => isOverlapping(currentRect, other));
          if (!collision) {
            optimizedObjects.push({ ...obj, x: checkX, y: checkY });
            found = true;
            break;
          }
        }
      }
      radius += step;
    }

    if (!found) {
      optimizedObjects.push(obj);
    }
  }

  return optimizedObjects;
}