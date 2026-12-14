#!/usr/bin/env bash
# Recrée le projet Angular 21 de test (Vitest) avec toutes ses branches.
# Usage : bash setup-fixture.sh <dossier>   (demande Node 20+ et un accès npm)
set -e
D=${1:-fleet}
npx -y @angular/cli@21 new "$D" --defaults --skip-git --skip-install --style=css --ssr=false
cd "$D" && npm install --no-audit --no-fund --legacy-peer-deps
rm -f src/app/app.spec.ts && git init -q -b main && git config user.email t@t && git config user.name t
mkdir -p src/app/vehicles src/app/cart src/app/pricing
cat > src/app/vehicles/vehicle.model.ts <<'EOF'
export type VehicleStatus = 'AVAILABLE' | 'IN_USE' | 'IMMOBILIZED';
export interface Vehicle { id: string; plate: string; status: VehicleStatus; }
EOF
cat > src/app/vehicles/vehicle.service.ts <<'EOF'
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Vehicle } from './vehicle.model';

@Injectable({ providedIn: 'root' })
export class VehicleService {
  private http = inject(HttpClient);

  getVehicles() {
    return this.http.get<Vehicle[]>('/api/vehicles');
  }

  immobilize(id: string) {
    return this.http.post(`/api/vehicles/${id}/immobilization`, {});
  }

  availableVehicles(list: Vehicle[]): Vehicle[] {
    return list.filter((v) => v.status === 'AVAILABLE');
  }
}
EOF
cat > src/app/vehicles/vehicle.service.spec.ts <<'EOF'
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { VehicleService } from './vehicle.service';

describe('VehicleService', () => {
  let service: VehicleService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(VehicleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('filters available vehicles', () => {
    const list = [
      { id: '1', plate: 'AA', status: 'AVAILABLE' as const },
      { id: '2', plate: 'BB', status: 'IN_USE' as const },
    ];
    expect(service.availableVehicles(list).length).toBe(1);
  });
});
EOF
cat > src/app/cart/cart.service.ts <<'EOF'
import { Injectable } from '@angular/core';

export interface CartLine { label: string; amount: number; }

@Injectable({ providedIn: 'root' })
export class CartService {
  total(lines: CartLine[], discount: number): number {
    const sum = lines.reduce((acc, l) => acc + l.amount, 0);
    return sum - discount;
  }
}
EOF
cat > src/app/pricing/pricing.service.ts <<'EOF'
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class PricingService {
  private readonly dailyRate = 50;

  rentalPrice(days: number): number {
    if (days === 0) {
      return -1;
    }
    const base = days * this.dailyRate;
    return days > 7 ? base * 0.9 : base;
  }

  formatPrice(amount: number): string {
    return `${amount.toFixed(2)} €`;
  }
}
EOF
git add -A && git commit -qm "init: application flotte"

git checkout -qb fix/142
sed -i 's/return sum - discount;/return Math.max(0, sum - discount);/' src/app/cart/cart.service.ts
git commit -qam "fix(#142): le total du panier ne peut plus être négatif quand la remise dépasse la somme"
git checkout -q main

git checkout -qb feature/booking
mkdir -p src/app/bookings specs
cat > specs/plan-booking.md <<'EOF'
# Plan : réservation d'un véhicule

## Étape 1 : validation d'une réservation (BookingService)
- RG1 : une réservation est refusée si le véhicule est immobilisé (raison : "VEHICLE_IMMOBILIZED").
- RG2 : la durée maximale d'une réservation est de 30 jours inclus. 31 jours ou plus : refusée (raison : "TOO_LONG").
- RG3 : la date de fin doit être après la date de début, sinon refusée (raison : "INVALID_DATES").
- Une réservation valide renvoie { valid: true }.

## Étape 2 : résumé de réservation (BookingSummaryComponent)
- RG4 : le résumé affiche le nombre de jours de la réservation.
- RG5 : une alerte "Longue durée" s'affiche quand la réservation dépasse 20 jours (21 jours et plus).
EOF
cat > src/app/bookings/booking.service.ts <<'EOF'
import { Injectable } from '@angular/core';
import { Vehicle } from '../vehicles/vehicle.model';

export interface Booking { start: string; end: string; }
export type BookingCheck = { valid: true } | { valid: false; reason: 'VEHICLE_IMMOBILIZED' | 'TOO_LONG' | 'INVALID_DATES' };

const DAY = 24 * 60 * 60 * 1000;

export function bookingDays(b: Booking): number {
  return Math.round((new Date(b.end).getTime() - new Date(b.start).getTime()) / DAY);
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  validate(booking: Booking, vehicle: Vehicle): BookingCheck {
    if (vehicle.status === 'IMMOBILIZED') {
      return { valid: false, reason: 'VEHICLE_IMMOBILIZED' };
    }
    const days = bookingDays(booking);
    if (days <= 0) {
      return { valid: false, reason: 'INVALID_DATES' };
    }
    if (days > 30) {
      return { valid: false, reason: 'TOO_LONG' };
    }
    return { valid: true };
  }
}
EOF
cat > src/app/bookings/booking-summary.component.ts <<'EOF'
import { Component, computed, input } from '@angular/core';
import { Booking, bookingDays } from './booking.service';

@Component({
  selector: 'app-booking-summary',
  template: `
    <div class="summary">
      <span class="days">{{ days() }} jours</span>
      @if (days() > 20) {
        <p class="alert">Longue durée</p>
      }
    </div>
  `,
})
export class BookingSummaryComponent {
  booking = input.required<Booking>();
  days = computed(() => bookingDays(this.booking()));
}
EOF
git add -A && git commit -qm "feat: validation et résumé de réservation"
BOOKING=$(git rev-parse HEAD)
git checkout -q main

git checkout -qb feature/booking-violated feature/booking
sed -i 's/if (days > 30)/if (days > 31)/' src/app/bookings/booking.service.ts
git commit -qam "feat: validation et résumé de réservation (variante)"
git checkout -q main

git checkout -qb develop main
cat > src/app/cart/cart-legacy.spec.ts <<'EOF'
import { CartService } from './cart.service';

describe('CartService (ancien test)', () => {
  it('applique la remise', () => {
    const service = new CartService();
    expect(service.total([{ label: 'a', amount: 100 }], 10)).toBe(80);
  });
});
EOF
git add -A && git commit -qm "test: ancien test panier"
git checkout -qb feature/booking-red && git cherry-pick "$BOOKING" >/dev/null
git checkout -q main

git checkout -qb big main && mkdir -p src/app/utils
i=0; for n in plate mileage fuel tire insurance driver license penalty deposit invoice tax refund route parking toll cleaning damage; do i=$((i+1)); cat > src/app/utils/$n.util.ts <<EOF
export function ${n}Score(value: number): string {
  if (value < 0) {
    return 'INVALID';
  }
  if (value >= $((i*10))) {
    return 'HIGH';
  }
  return value === 0 ? 'NONE' : 'LOW';
}
EOF
done
git add -A && git commit -qm "chore: utilitaires" && git checkout -q main
(find src -type f -exec sha1sum {} \; | sort) > /dev/null
echo "Projet prêt dans $(pwd). Branches : $(git branch --format='%(refname:short)' | tr '\n' ' ')"
