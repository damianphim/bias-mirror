export const categories = {
  geographic_focus: ['North America', 'Latin America & Caribbean', 'Europe', 'Africa', 'Asia', 'Oceania', 'Multiple regions', 'Unknown'],
  gender_representation: ['Women', 'Men', 'Nonbinary', 'Mixed', 'Unknown']
};

export const groupPattern = /^[a-zA-Z0-9_-]{1,80}$/;
import { project, anonKey } from './settings.js';
export const local = !project;

export async function request(path, body, signal = AbortSignal.timeout(30000)) {
  if (!project || !anonKey) throw new Error('Missing dashboard/settings.js. Check shared setup.');
  const response = await fetch(project + path, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', apikey: anonKey,
      Authorization: 'Bearer ' + anonKey },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error('Group service returned ' + response.status + '. Check setup and access code.');
  return response.json();
}

export async function groupRows(group) {
  if (!groupPattern.test(group)) throw new Error('Enter a valid group ID.');
  if (!local) return request('/rest/v1/rpc/mirror_counts', { room: group });
  const records = await chrome.storage.local.get(null);
  const prefix = 'scan:' + group + ':';
  return Object.keys(records).filter(key => key.startsWith(prefix)).map(key => records[key]);
}

export async function save(group, fingerprint, analysis) {
  if (local) {
    await chrome.storage.local.set({ ['scan:' + group + ':' + fingerprint]: analysis });
  } else {
    await request('/rest/v1/rpc/mirror_save', { room: group, fingerprint, ...analysis });
  }
}
