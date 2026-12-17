import { cpSync, mkdirSync } from 'node:fs';
import { bundle } from '../scripts/common.mjs';

mkdirSync('classical/dist', { recursive: true });
cpSync('shared/index.html', 'classical/dist/index.html');
cpSync('shared/global.css', 'classical/dist/global.css');
await bundle({ app: 'classical/main.ts' }, 'classical/dist');
