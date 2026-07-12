import { readFileSync, writeFileSync, existsSync } from 'fs';

const filePath = 'node_modules/@nuxt/nitro-server/dist/runtime/handlers/renderer.mjs';

// 纯静态（SSG / GitHub Pages）构建时可能没有该文件，直接跳过，避免 postinstall 失败
if (!existsSync(filePath)) {
  console.log('[patch-nitro] 未找到 renderer.mjs，跳过补丁（静态构建模式）');
  process.exit(0);
}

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
