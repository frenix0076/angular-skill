#!/usr/bin/env bash
# Crée un dépôt de test avec un rebase en conflit. Usage : bash setup-conflict.sh <dossier>
set -e
D=${1:-rebase-fixture}; rm -rf "$D"; mkdir -p "$D" && cd "$D" && git init -q -b main
git config user.email t@t && git config user.name t
cat > pricing.ts <<'TS'
import { round } from './math';

export class Pricing {
  dailyRate = 50;
  price(days: number): number {
    return round(days * this.dailyRate);
  }
}
TS
git add -A && git commit -qm init
git checkout -qb feature
sed -i "s#import { round } from './math';#import { round } from './math';\nimport { euro } from './format';#" pricing.ts
sed -i 's/dailyRate = 50;/dailyRate = 55;/' pricing.ts
sed -i 's#^}$#  formatPrice(v: number): string {\n    return euro(v);\n  }\n}#' pricing.ts
git commit -qam "feat: formatPrice"
git checkout -q main
sed -i "s#import { round } from './math';#import { round } from './math';\nimport { plural } from './text';#" pricing.ts
sed -i 's/dailyRate = 50;/dailyRate = 60;/' pricing.ts
sed -i 's#^}$#  formatDays(d: number): string {\n    return plural(d, "jour");\n  }\n}#' pricing.ts
git commit -qam "feat: formatDays"
git checkout -q feature
git rebase main || echo "Conflit prêt : lance le skill dans $(pwd)"
