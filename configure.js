import { cpSync, readFileSync, writeFileSync } from 'node:fs';

const project = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(project) ||
    JSON.parse(Buffer.from(anonKey?.split('.')[1] || '', 'base64url')).role !== 'anon') {
  throw new Error('Expected a Supabase project URL and public anon JWT.');
}
const manifest = JSON.parse(readFileSync('extension/manifest.json'));
manifest.host_permissions = [project + '/*'];
cpSync('extension', 'shared', { recursive: true });
writeFileSync('shared/manifest.json', JSON.stringify(manifest, null, 2));
writeFileSync('shared/dashboard/settings.js',
  'export const project = ' + JSON.stringify(project) + ';\nexport const anonKey = ' + JSON.stringify(anonKey) + ';\n');
