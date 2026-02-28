import { Point, Line, Opening } from "@/types/canvas";

export function generateLayoutDescription(points: Point[], lines: Line[], openings?: Opening[]): string {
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

  let openingsText = "";
  if (openings && openings.length > 0) {
    openingsText = openings.map(o => 
      `${o.type === 'WINDOW' ? 'Cửa sổ' : 'Cửa ra vào'} từ (${o.startX}, ${o.startY}) đến (${o.endX}, ${o.endY})`
    ).join("; ");
  }

  return `Bản vẽ lớp học bao gồm các điểm: ${pointsText}. Các bức tường: ${linesText}. ${openingsText ? `Các ô cửa: ${openingsText}.` : ''} Đơn vị tính là ô lưới (40px mỗi ô).`;
}
