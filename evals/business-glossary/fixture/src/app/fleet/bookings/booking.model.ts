export interface Booking { id: string; vehicleId: string; driverId: string; start: string; end: string; returnMileage?: number; }
export interface Driver { id: string; name: string; licenseCategory: 'B' | 'C'; }
