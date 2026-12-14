export interface Claim { id: string; vehicleId: string; type: ClaimType; amount: number; }
export enum ClaimType { ACCIDENT = 'ACCIDENT', BREAKDOWN = 'BREAKDOWN', THEFT = 'THEFT' }
