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

export type RoomObject = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
};

export type Tool = 'POINT' | 'LINE' | 'DELETE_POINT' | 'DELETE_LINE' | 'OBJECT_SELECT' | 'DELETE_OBJECT';
