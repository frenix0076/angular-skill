#!/usr/bin/env node
// Hook Claude Code (PreToolUse) : empêche la lecture directe des fichiers de thèmes
// du glossaire, pour forcer le passage par scripts/glossary-lookup.mjs.
// Code de sortie 2 = action refusée, le message stderr est renvoyé à l'agent.
let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  let data = {};
  try { data = JSON.parse(input); } catch { process.exit(0); }
  const t = data.tool_input || {};
  const target = [t.file_path, t.path, t.pattern, t.glob].filter(Boolean).join(' ').replace(/\\/g, '/');
  if (/docs\/glossary\/themes/.test(target) || /docs\/glossary\/?(\*\*.*)?(\s|$)/.test(target)) {
    console.error('Lecture directe du glossaire bloquée. Utilise : node scripts/glossary-lookup.mjs <terme> (ou --themes, --theme <nom> pour la maintenance).');
    process.exit(2);
  }
  process.exit(0);
});
