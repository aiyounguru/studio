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
      // Kiểm tra khoảng cách tâm
      const midOpX = (op.startX + op.endX) / 2;
      const midOpY = (op.startY + op.endY) / 2;
      const dist = Math.sqrt(Math.pow(obj.x + obj.width/2 - midOpX, 2) + Math.pow(obj.y + obj.height/2 - midOpY, 2));
      
      if (dist < 70) {
        obstructions.push(`Đồ vật "${obj.name}" quá gần ${op.type === 'DOOR' ? 'Cửa ra vào' : 'Cửa sổ'}, gây cản trở.`);
      }
    });
  });

  // Kiểm tra chồng chéo giữa các đồ vật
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

  const objectsText = objects.map(obj => 
    `"${obj.name}" (${obj.width}x${obj.height}) tại vị trí [${obj.x}, ${obj.y}]`
  ).join(", ");

  const openingsText = openings.map(o => 
    `${o.type === 'WINDOW' ? 'Cửa sổ' : 'Cửa chính'} tại [${o.startX}, ${o.startY}]`
  ).join(", ");

  return `Phòng học tại nhà. Cấu trúc cố định: ${openingsText}. Nội thất hiện có: ${objectsText}.`;
}

export function calculateOptimizedLayout(
  points: Point[],
  openings: Opening[],
  objects: RoomObject[],
  goal: OptimizationGoal
): RoomObject[] {
  if (points.length === 0) return objects;

  const xCoords = points.map(p => p.x);
  const yCoords = points.map(p => p.y);
  
  // Thiết lập biên an toàn cực kỳ nghiêm ngặt (cách tường 20px)
  const padding = 20;
  const minX = Math.min(...xCoords) + padding;
  const maxX = Math.max(...xCoords) - padding;
  const minY = Math.min(...yCoords) + padding;
  const maxY = Math.max(...yCoords) - padding;

  const windows = openings.filter(o => o.type === 'WINDOW');
  const doors = openings.filter(o => o.type === 'DOOR');

  const optimizedObjects: RoomObject[] = [];

  const isOverlapping = (rect1: any, rect2: any) => {
    const margin = 5; // Khoảng cách tối thiểu giữa các đồ vật
    return !(rect1.x + rect1.width + margin <= rect2.x || 
             rect1.x >= rect2.x + rect2.width + margin || 
             rect1.y + rect1.height + margin <= rect2.y || 
             rect1.y >= rect2.y + rect2.height + margin);
  };

  // Phân loại đồ vật
  const desks = objects.filter(o => o.name.toLowerCase().includes('bàn'));
  const others = objects.filter(o => !o.name.toLowerCase().includes('bàn'));
  const sortedToProcess = [...desks, ...others];

  for (const obj of sortedToProcess) {
    let bestX = obj.x;
    let bestY = obj.y;

    // Xác định điểm neo lý tưởng dựa trên mục tiêu
    if (goal === 'LIGHTING' && windows.length > 0) {
      if (obj.name.toLowerCase().includes('bàn')) {
        bestX = windows[0].startX;
        bestY = windows[0].startY;
      } else {
        bestX = minX;
        bestY = maxY - obj.height;
      }
    } else if (goal === 'LEARNING') {
      // Góc xa cửa nhất
      if (doors.length > 0) {
        const doorX = (doors[0].startX + doors[0].endX) / 2;
        bestX = doorX > (minX + maxX) / 2 ? minX : maxX - obj.width;
        bestY = minY;
      } else {
        bestX = minX;
        bestY = minY;
      }
    } else if (goal === 'REST') {
      // Dồn vào các góc để tạo khoảng trống ở giữa
      bestX = (optimizedObjects.length % 2 === 0) ? minX : maxX - obj.width;
      bestY = (optimizedObjects.length < 2) ? minY : maxY - obj.height;
    }

    // Thuật toán tìm vị trí trống gần nhất (Spiral Search)
    let found = false;
    let radius = 0;
    const maxRadius = 1000;
    const step = 20;

    while (!found && radius < maxRadius) {
      // Kiểm tra các điểm xung quanh điểm lý tưởng
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
        let checkX = bestX + Math.cos(angle) * radius;
        let checkY = bestY + Math.sin(angle) * radius;

        // Snap lưới và ép vào trong biên phòng
        checkX = Math.round(Math.max(minX, Math.min(checkX, maxX - obj.width)) / 20) * 20;
        checkY = Math.round(Math.max(minY, Math.min(checkY, maxY - obj.height)) / 20) * 20;

        const currentRect = { x: checkX, y: checkY, width: obj.width, height: obj.height };
        
        // Kiểm tra va chạm với các vật đã đặt trước đó
        const collision = optimizedObjects.some(other => isOverlapping(currentRect, other));

        if (!collision) {
          optimizedObjects.push({ ...obj, x: checkX, y: checkY });
          found = true;
          break;
        }
      }
      radius += step;
    }

    // Fallback nếu không tìm thấy vị trí hoàn hảo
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
