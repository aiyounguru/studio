import { Point, Line, Opening, RoomObject } from "@/types/canvas";

export interface LayoutAnalysis {
  numWalls: number;
  numWindows: number;
  numDoors: number;
  numFurniture: number;
  isRoomClosed: boolean;
  furnitureDensity: number; // Tỉ lệ đồ vật / diện tích ước tính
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

  // Tính diện tích bao quanh đơn giản (Bounding Box)
  const xCoords = points.map(p => p.x);
  const yCoords = points.map(p => p.y);
  const width = Math.max(...xCoords, 0) - Math.min(...xCoords, 0);
  const height = Math.max(...yCoords, 0) - Math.min(...yCoords, 0);
  const totalArea = width * height || 1;

  // Mật độ nội thất (số vật thể trên 10000 đơn vị diện tích)
  const furnitureDensity = (numFurniture * 10000) / totalArea;

  // Kiểm tra vật cản (đồ vật quá gần cửa)
  const obstructions: string[] = [];
  openings.forEach(op => {
    objects.forEach(obj => {
      const distStart = Math.sqrt(Math.pow(obj.x - op.startX, 2) + Math.pow(obj.y - op.startY, 2));
      const distEnd = Math.sqrt(Math.pow(obj.x - op.endX, 2) + Math.pow(obj.y - op.endY, 2));
      if (distStart < 60 || distEnd < 60) {
        obstructions.push(`Đồ vật "${obj.name}" đang chắn lối đi tại ${op.type === 'DOOR' ? 'Cửa ra vào' : 'Cửa sổ'}`);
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
  if (points.length === 0) return "Không có bản vẽ nào.";

  const pointsText = points
    .map((p, i) => `Điểm ${i}: (${p.x}, ${p.y})`)
    .join("; ");
  
  const linesText = lines
    .map((l) => {
      const p1 = points[l.start];
      const p2 = points[l.end];
      if (!p1 || !p2) return "";
      return `Tường nối từ (${p1.x}, ${p1.y}) đến (${p2.x}, ${p2.y})`;
    })
    .filter(Boolean)
    .join("; ");

  const openingsText = openings.map(o => 
    `${o.type === 'WINDOW' ? 'Cửa sổ' : 'Cửa ra vào'} từ (${o.startX}, ${o.startY}) đến (${o.endX}, ${o.endY})`
  ).join("; ");

  const objectsText = objects.map(obj => 
    `Đồ vật "${obj.name}" tại vị trí (${obj.x}, ${obj.y}), kích thước ${obj.width}x${obj.height}`
  ).join("; ");

  return `
Bản vẽ lớp học:
- Các điểm mốc: ${pointsText}
- Các bức tường: ${linesText}
- Các ô cửa: ${openingsText || "Chưa có cửa"}
- Nội thất hiện tại: ${objectsText || "Chưa có đồ vật"}
Đơn vị tính là ô lưới (40px mỗi ô). Hãy dựa vào các vị trí tương đối này để đánh giá.
`;
}
