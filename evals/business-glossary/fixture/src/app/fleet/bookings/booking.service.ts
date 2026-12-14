import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class BookingService {
  // Une restitution clôture la réservation et enregistre le kilométrage de retour
  closeBooking(id: string, returnMileage: number) { return { id, returnMileage }; }
}
