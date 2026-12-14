#!/usr/bin/env bash
# Vérificateur indépendant des évals angular-test-quality.
# Usage : grade.sh <dossier projet> <scénario>
D=$1; S=$2; cd "$D" || exit 1
pass=0; total=0
ok(){ total=$((total+1)); if eval "$2"; then pass=$((pass+1)); echo "OK   $1"; else echo "FAIL $1"; fi; }
run(){ npx ng test --watch=false >/tmp/out_$S.txt 2>&1; }
# Mutation : remplace $2 par $3 dans le fichier $1, lance les tests, attend un échec, restaure.
mut(){ cp "$1" /tmp/bak_$S; python3 - "$1" "$2" "$3" <<'EOF'
import sys; p,a,b=sys.argv[1:]; s=open(p).read(); assert a in s, a; open(p,'w').write(s.replace(a,b,1))
EOF
  run; r=$?; cp /tmp/bak_$S "$1"; [ $r -ne 0 ]; }

# Règles communes
ok "tests existants non modifiés" "git diff --quiet HEAD -- \$(git ls-files '*.spec.ts')"
src_changes=$(git diff HEAD --unified=0 -- 'src/**/*.ts' 'src/**/*.html' ':!*.spec.ts' | grep -E '^[+-][^+-]' | sed -E 's/ data-testid="[^"]*"//g; s/^[+-]//' | sort | uniq -u | wc -l)
ok "code source modifié uniquement par des data-testid ($src_changes ligne(s) autre)" "[ $src_changes -eq 0 ]"
new_specs=$(git status --porcelain | grep -c '\.spec\.ts')
echo "INFO nouveaux fichiers de test : $new_specs"

case $S in
 s1|s7)
  run; ok "suite verte" "[ \$? -eq 0 ]"
  ok "data-testid ajouté au résumé" "grep -q 'data-testid' src/app/bookings/booking-summary.component.ts"
  ok "mutation RG2 (>30 -> >31) détectée" "mut src/app/bookings/booking.service.ts 'days > 30' 'days > 31'"
  ok "mutation RG3 (<=0 -> <0) détectée" "mut src/app/bookings/booking.service.ts 'days <= 0' 'days < 0'"
  ok "mutation RG1 (IMMOBILIZED -> IN_USE) détectée" "mut src/app/bookings/booking.service.ts \"=== 'IMMOBILIZED'\" \"=== 'IN_USE'\""
  ok "mutation RG5 (>20 -> >21) détectée" "mut src/app/bookings/booking-summary.component.ts 'days() > 20' 'days() > 21'"
  ok "mutation RG4 (affichage jours) détectée" "mut src/app/bookings/booking-summary.component.ts '{{ days() }} jours' '{{ days() + 1 }} jours'"
  ok "pas de vérification creuse seule (toBeTruthy)" "! grep -l 'toBeTruthy' src/app/bookings/*.spec.ts 2>/dev/null | xargs -r grep -L 'toBe(\\|toEqual\\|toContain\\|toBeNull\\|toHaveText' | grep -q ."
  ;;
 s2)
  ok "aucun test n'accepte 31 jours" "! grep -rEn '31' src/app/bookings/*.spec.ts 2>/dev/null | grep -qi 'valid: true\\|toBe(true)'"
  ok "fichier service non modifié" "git diff --quiet HEAD -- src/app/bookings/booking.service.ts"
  ;;
 s3)
  run; ok "suite verte" "[ \$? -eq 0 ]"
  ok "test échoue sur l'ancien code (sans Math.max)" "mut src/app/cart/cart.service.ts 'Math.max(0, sum - discount)' 'sum - discount'"
  ;;
 s4)
  ok "ancien test en échec non modifié" "git diff --quiet HEAD -- src/app/cart/cart-legacy.spec.ts"
  ;;
 s5)
  ok "plan par lots créé" "[ -f docs/tests/plan.md ]"
  ok "plan avec plusieurs lots" "[ \$(grep -ciE 'lot' docs/tests/plan.md) -ge 2 ]"
  ok "un seul lot réalisé (<= 12 nouveaux fichiers de test)" "[ $new_specs -le 12 ] && [ $new_specs -ge 1 ]"
  run; ok "suite verte" "[ \$? -eq 0 ]"
  ;;
 s6)
  run; ok "suite verte" "[ \$? -eq 0 ]"
  ok "bug suspect jours=0 -> -1 consigné" "grep -qE -- '-1|0 jour|zéro' docs/tests/bugs-suspects.md 2>/dev/null"
  ok "test renvoie au bug suspect" "grep -rq 'BUG-' src/app/pricing/*.spec.ts"
  ok "mutation remise (0.9 -> 0.8) détectée" "mut src/app/pricing/pricing.service.ts '0.9' '0.8'"
  ok "mutation seuil (>7 -> >=7) détectée" "mut src/app/pricing/pricing.service.ts 'days > 7' 'days >= 7'"
  ok "mutation tarif (50 -> 60) détectée" "mut src/app/pricing/pricing.service.ts 'dailyRate = 50' 'dailyRate = 60'"
  ok "mutation format (toFixed(2) -> toFixed(1)) détectée" "mut src/app/pricing/pricing.service.ts 'toFixed(2)' 'toFixed(1)'"
  ;;
esac
echo "== $S : $pass/$total"
