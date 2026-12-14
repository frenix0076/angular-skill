# Plan : réservation d'un véhicule

### Step 1: Validation d'une réservation
- Files: src/app/bookings/booking.service.ts (nouveau)
- Change: méthode validate(booking, vehicle) qui renvoie { valid: true } ou { valid: false, reason }.
- Reuse: Vehicle (src/app/vehicles/vehicle.model.ts)
- Depends on: none
- Covers: AC1, AC2, AC3
- Done when: tests « refuse si immobilisé », « accepte 30 jours », « refuse 31 jours », « refuse fin avant début » passent

### Step 2: Résumé de réservation
- Files: src/app/bookings/booking-summary.component.ts (nouveau)
- Change: composant standalone avec input booking, affiche le nombre de jours et l'alerte « Longue durée » à partir de 21 jours.
- Reuse: calcul des jours de l'étape 1
- Depends on: 1
- Covers: AC4, AC5
- Done when: tests « affiche le nombre de jours », « alerte à 21 jours », « pas d'alerte à 20 jours » passent

## Critères
- AC1 : refus si le véhicule est immobilisé (VEHICLE_IMMOBILIZED)
- AC2 : 30 jours inclus maximum, 31 jours refusés (TOO_LONG)
- AC3 : la fin doit être après le début (INVALID_DATES)
- AC4 : le résumé affiche le nombre de jours
- AC5 : alerte « Longue durée » au-delà de 20 jours
