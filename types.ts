
export enum AppState {
  MONITORING = 'MONITORING',
  WARNING = 'WARNING',
  SOS_COUNTDOWN = 'SOS_COUNTDOWN',
  SOS_ACTIVE = 'SOS_ACTIVE',
  OFFLINE_MODE = 'OFFLINE_MODE'
}

export enum RiskLevel {
  SAFE = 'SAFE',
  MODERATE = 'MODERATE',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface Coordinates {
  lat: number;
  lng: number;
  accuracy?: number; // GPS accuracy in meters
  altitude?: number | null; // meters
  speed?: number | null; // m/s
  heading?: number | null; // degrees
}

export interface SensorData {
  waterLevel: number; // meters
  rainfall: number; // mm/h
  windSpeed: number; // km/h
  acceleration: number; // m/s^2 (vector magnitude)
  isMoving: boolean;
  batteryLevel: number;
  signalStrength: number;
}

export interface RescueMessage {
  id: string;
  timestamp: number;
  location: Coordinates;
  status: string;
  battery: number;
  riskAnalysis: string;
}

export interface SafeZone {
  name: string;
  coords: Coordinates;
  distance: number; // meters
  type: 'SHELTER' | 'HIGH_GROUND' | 'HOSPITAL';
}

export interface Contact {
  id: string;
  name: string;
  number: string;
  relation: string;
}
