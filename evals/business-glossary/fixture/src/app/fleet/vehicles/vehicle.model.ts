export interface Vehicle { id: string; plate: string; mileage: number; tco: number; status: VehicleStatus; }
export enum VehicleStatus { AVAILABLE = 'AVAILABLE', IN_USE = 'IN_USE', IMMOBILIZED = 'IMMOBILIZED' }
