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
 * Kiểm tra xem một điểm có nằm trong đa giác được tạo bởi các bức tường không.
 */
export function isPointInPolygon(x: number, y: number, points: Point[], lines: Line[]): boolean {
  if (points.length < 3 || lines.length < 3) return true; // Cho phép nếu chưa vẽ xong phòng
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
 * Kiểm tra xem toàn bộ đồ vật có nằm trong phòng không.
 */
export function isObjectInsideRoom(rect: {x: number, y: number, w: number, h: number}, points: Point[], lines: Line[]): boolean {
  const margin = 5; // Khoảng cách an toàn nhỏ so với tường
  const corners = [
    { x: rect.x - margin, y: rect.y - margin },
    { x: rect.x + rect.w + margin, y: rect.y - margin },
    { x: rect.x - margin, y: rect.y + rect.h + margin },
    { x: rect.x + rect.w + margin, y: rect.y + rect.h + margin },
    { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 }
  ];
  return corners.every(c => isPointInPolygon(c.x, c.y, points, lines));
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
      
      if (dist < 70) {
        obstructions.push(`Đồ vật "${obj.name}" quá gần ${op.type === 'DOOR' ? 'Cửa ra vào' : 'Cửa sổ'}, gây cản trở.`);
      }
    });
  });

  for (let i = 0; i < objects.length; i++) {
    for (let j = i + 1; j < objects.length; j++) {
      const a = objects[i];
      const b = objects[j];
      if (!(a.x + a.width <= b.x || a.x >= b.x + b.width || a.y + a.height <= b.y || a.y >= b.y + b.height)) {
        obstructions.push(`Đồ vật "${a.name}" và "${b.name}" đang bị chồng lên nhau.`);
      }
    }
  }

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
  const objectsText = objects.map(obj => `"${obj.name}" tại [${obj.x}, ${obj.y}]`).join(", ");
  const openingsText = openings.map(o => `${o.type === 'WINDOW' ? 'Cửa sổ' : 'Cửa chính'} tại [${o.startX}, ${o.startY}]`).join(", ");
  return `Phòng học tại nhà. Cấu trúc cố định: ${openingsText}. Nội thất hiện có: ${objectsText}.`;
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
    const margin = 10;
    return !(rect1.x + rect1.width + margin <= rect2.x || 
             rect1.x >= rect2.x + rect2.width + margin || 
             rect1.y + rect1.height + margin <= rect2.y || 
             rect1.y >= rect2.y + rect2.height + margin);
  };

  const sortedToProcess = [...objects].sort((a, b) => {
    if (a.name.toLowerCase().includes('bàn')) return -1;
    if (b.name.toLowerCase().includes('bàn')) return 1;
    return 0;
  });

  for (const obj of sortedToProcess) {
    let bestX = obj.x;
    let bestY = obj.y;

    if (goal === 'LIGHTING' && windows.length > 0) {
      if (obj.name.toLowerCase().includes('bàn')) {
        bestX = windows[0].startX - obj.width / 2;
        bestY = windows[0].startY - obj.height / 2;
      } else {
        bestX = minX + 40;
        bestY = maxY - obj.height - 40;
      }
    } else if (goal === 'LEARNING') {
      if (doors.length > 0) {
        const doorX = (doors[0].startX + doors[0].endX) / 2;
        bestX = doorX > (minX + maxX) / 2 ? minX + 40 : maxX - obj.width - 40;
        bestY = minY + 40;
      } else {
        bestX = minX + 40;
        bestY = minY + 40;
      }
    } else if (goal === 'REST') {
      bestX = (optimizedObjects.length % 2 === 0) ? minX + 40 : maxX - obj.width - 40;
      bestY = (optimizedObjects.length < 2) ? minY + 40 : maxY - obj.height - 40;
    }

    let found = false;
    let radius = 0;
    const maxRadius = 1200;
    const step = 30;

    while (!found && radius < maxRadius) {
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 12) {
        let checkX = bestX + Math.cos(angle) * radius;
        let checkY = bestY + Math.sin(angle) * radius;

        checkX = Math.round(checkX / 20) * 20;
        checkY = Math.round(checkY / 20) * 20;

        const currentRect = { x: checkX, y: checkY, width: obj.width, height: obj.height };
        
        // KIỂM TRA NGHIÊM NGẶT: Phải nằm trong đa giác VÀ không chồng lấn
        if (isObjectInsideRoom({ x: checkX, y: checkY, w: obj.width, h: obj.height }, points, lines)) {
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
