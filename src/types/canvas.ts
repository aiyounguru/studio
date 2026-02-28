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

export type OpeningType = 'WINDOW' | 'DOOR';

export type Opening = {
  id: string;
  type: OpeningType;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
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

export type Tool = 
  | 'POINT' 
  | 'LINE' 
  | 'DELETE_POINT' 
  | 'DELETE_LINE' 
  | 'WINDOW' 
  | 'DOOR' 
  | 'DELETE_OPENING'
  | 'OBJECT_SELECT' 
  | 'DELETE_OBJECT' 
  | 'PAN'
  | 'VIEW_ONLY';

export type OptimizationGoal = 'LEARNING' | 'REST' | 'LIGHTING';
