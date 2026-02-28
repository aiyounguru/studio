export type Point = {
  x: number;
  y: number;
  id: string;
};

export type Line = {
  id: string;
  start: number; // Index in points array
  end: number;   // Index in points array
};

export type Tool = 'POINT' | 'LINE' | 'DELETE_POINT' | 'DELETE_LINE' | 'CLEAR_ALL';