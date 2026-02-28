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

  const xCoords = points.map(p => p.x);
  const yCoords = points.map(p => p.y);
  const minX = Math.min(...xCoords, 0);
  const maxX = Math.max(...xCoords, 0);
  const minY = Math.min(...yCoords, 0);
  const maxY = Math.max(...yCoords, 0);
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
      
      if (dist < 80) {
        obstructions.push(`Đồ vật "${obj.name}" quá gần ${op.type === 'DOOR' ? 'Cửa ra vào' : 'Cửa sổ'}, gây cản trở di chuyển.`);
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

  const objectsText = objects.map(obj => 
    `"${obj.name}" tại (${obj.x}, ${obj.y}), cỡ ${obj.width}x${obj.height}`
  ).join("; ");

  const openingsText = openings.map(o => 
    `${o.type === 'WINDOW' ? 'Cửa sổ' : 'Cửa ra vào'} tại (${o.startX}, ${o.startY}) đến (${o.endX}, ${o.endY})`
  ).join("; ");

  return `Phòng học cá nhân: Cửa sổ/Cửa chính cố định tại [${openingsText}]. Nội thất: [${objectsText}].`;
}

/**
 * Thuật toán sắp xếp không chồng chéo và nằm trong biên phòng
 */
export function calculateOptimizedLayout(
  points: Point[],
  openings: Opening[],
  objects: RoomObject[],
  goal: OptimizationGoal
): RoomObject[] {
  if (points.length === 0) return objects;

  // Xác định biên của phòng
  const xCoords = points.map(p => p.x);
  const yCoords = points.map(p => p.y);
  const margin = 40;
  const minX = Math.min(...xCoords) + margin;
  const maxX = Math.max(...xCoords) - margin;
  const minY = Math.min(...yCoords) + margin;
  const maxY = Math.max(...yCoords) - margin;

  const windows = openings.filter(o => o.type === 'WINDOW');
  const doors = openings.filter(o => o.type === 'DOOR');

  const optimizedObjects: RoomObject[] = [];

  // Helper để kiểm tra va chạm giữa 2 hình chữ nhật
  const isOverlapping = (rect1: any, rect2: any) => {
    return !(rect1.x + rect1.width + 10 <= rect2.x || 
             rect1.x >= rect2.x + rect2.width + 10 || 
             rect1.y + rect1.height + 10 <= rect2.y || 
             rect1.y >= rect2.y + rect2.height + 10);
  };

  // Ưu tiên sắp xếp các vật quan trọng trước (bàn học)
  const sortedObjects = [...objects].sort((a, b) => {
    const isDeskA = a.name.toLowerCase().includes('bàn');
    const isDeskB = b.name.toLowerCase().includes('bàn');
    if (isDeskA && !isDeskB) return -1;
    if (!isDeskA && isDeskB) return 1;
    return 0;
  });

  for (const obj of sortedObjects) {
    let targetX = obj.x;
    let targetY = obj.y;

    // 1. Xác định vị trí lý tưởng theo mục tiêu
    if (goal === 'LIGHTING' && windows.length > 0) {
      if (obj.name.toLowerCase().includes('bàn')) {
        targetX = windows[0].startX;
        targetY = windows[0].startY;
      } else {
        targetX = minX;
        targetY = minY;
      }
    } else if (goal === 'LEARNING') {
      // Bàn học vào góc yên tĩnh (xa cửa ra vào nhất)
      if (obj.name.toLowerCase().includes('bàn') && doors.length > 0) {
        const doorX = (doors[0].startX + doors[0].endX) / 2;
        targetX = doorX > (minX + maxX) / 2 ? minX : maxX - obj.width;
        targetY = minY;
      } else {
        targetX = minX;
        targetY = minY;
      }
    } else if (goal === 'REST') {
      // Đẩy mọi thứ ra sát tường
      targetX = minX;
      targetY = maxY - obj.height;
    }

    // 2. Tìm vị trí trống gần mục tiêu nhất mà không đè lên vật khác
    let found = false;
    let attempt = 0;
    const maxAttempts = 50;

    while (!found && attempt < maxAttempts) {
      // Đảm bảo nằm trong biên
      let checkX = Math.max(minX, Math.min(targetX, maxX - obj.width));
      let checkY = Math.max(minY, Math.min(targetY, maxY - obj.height));
      
      // Snap vào lưới
      checkX = Math.round(checkX / 40) * 40;
      checkY = Math.round(checkY / 40) * 40;

      const currentRect = { x: checkX, y: checkY, width: obj.width, height: obj.height };
      
      const collision = optimizedObjects.some(other => isOverlapping(currentRect, other));

      if (!collision) {
        optimizedObjects.push({ ...obj, x: checkX, y: checkY });
        found = true;
      } else {
        // Nếu va chạm, dịch chuyển sang phải hoặc xuống dưới
        targetX += 40;
        if (targetX > maxX - obj.width) {
          targetX = minX;
          targetY += 40;
        }
        attempt++;
      }
    }

    // Nếu không tìm được chỗ trống tối ưu, giữ nguyên vị trí nhưng ép vào biên
    if (!found) {
      optimizedObjects.push({
        ...obj,
        x: Math.max(minX, Math.min(obj.x, maxX - obj.width)),
        y: Math.max(minY, Math.min(obj.y, maxY - obj.height))
      });
    }
  }

  return optimizedObjects;
}
