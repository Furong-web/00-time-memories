import { readFileSync, writeFileSync } from 'fs';

const filePath = 'node_modules/@nuxt/nitro-server/dist/runtime/handlers/renderer.mjs';
let content = readFileSync(filePath, 'utf8');

// Remove NUXT_PAYLOAD_INLINE from the import statement
content = content.replace(
  /import \{ (.*?) \} from "#internal\/nuxt\/nitro-config\.mjs"/,
  (match, imports) => {
    const vars = imports.split(', ').filter(v => v.trim() !== 'NUXT_PAYLOAD_INLINE');
    return 'import { ' + vars.join(', ') + ' } from "#internal/nuxt/nitro-config.mjs"';
  }
);

// Add default false for NUXT_PAYLOAD_INLINE before its usage
content = content.replace(
  'const _PAYLOAD_INLINE = !_PAYLOAD_EXTRACTION || NUXT_PAYLOAD_INLINE;',
  'const NUXT_PAYLOAD_INLINE = false;\nconst _PAYLOAD_INLINE = !_PAYLOAD_EXTRACTION || NUXT_PAYLOAD_INLINE;'
);

writeFileSync(filePath, content);
console.log('renderer.mjs patched successfully!');
