import { Point, Line, Opening, RoomObject } from "@/types/canvas";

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
