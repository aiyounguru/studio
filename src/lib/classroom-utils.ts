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
      // Check proximity to opening line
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
 * Engine tối ưu hóa vị trí đồ vật nội bộ (Dự phòng cho AI)
 */
export function calculateOptimizedLayout(
  points: Point[],
  openings: Opening[],
  objects: RoomObject[],
  goal: OptimizationGoal
): RoomObject[] {
  if (points.length === 0) return objects;

  const xCoords = points.map(p => p.x);
  const yCoords = points.map(p => p.y);
  const minX = Math.min(...xCoords) + 40;
  const maxX = Math.max(...xCoords) - 120;
  const minY = Math.min(...yCoords) + 40;
  const maxY = Math.max(...yCoords) - 100;

  const windows = openings.filter(o => o.type === 'WINDOW');
  
  return objects.map((obj, index) => {
    let newX = obj.x;
    let newY = obj.y;

    if (goal === 'LIGHTING' && windows.length > 0) {
      // Đưa bàn học (vật đầu tiên hoặc tên có chữ 'bàn') gần cửa sổ
      if (index === 0 || obj.name.toLowerCase().includes('bàn')) {
        newX = windows[0].startX;
        newY = windows[0].startY;
      } else {
        newX = minX + (index * 100) % (maxX - minX);
        newY = maxY - 40;
      }
    } else if (goal === 'LEARNING') {
      // Sắp xếp ngăn nắp sát tường, bàn quay vào tường để tập trung
      newX = minX;
      newY = minY + (index * 100);
    } else if (goal === 'REST') {
      // Đưa đồ vật ra các góc để tạo khoảng trống giữa phòng
      const corners = [
        {x: minX, y: minY},
        {x: maxX, y: minY},
        {x: minX, y: maxY},
        {x: maxX, y: maxY}
      ];
      const corner = corners[index % 4];
      newX = corner.x;
      newY = corner.y;
    }

    // Đảm bảo không vượt quá biên phòng
    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    // Làm tròn theo lưới 40px
    newX = Math.round(newX / 40) * 40;
    newY = Math.round(newY / 40) * 40;

    return { ...obj, x: newX, y: newY };
  });
}
