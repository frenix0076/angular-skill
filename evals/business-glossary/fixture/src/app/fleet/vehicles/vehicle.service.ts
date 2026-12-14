import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
@Injectable({ providedIn: 'root' })
export class VehicleService {
  private http = inject(HttpClient);
  getVehicles() { return this.http.get('/api/vehicles'); }
  immobilize(id: string) { return this.http.post(`/api/vehicles/${id}/immobilization`, {}); }
}
