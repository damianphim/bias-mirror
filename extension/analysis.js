import { categories } from './dashboard/data.js';

const regions = [
  /\b(?:united states|usa|canada|canadian|mexico|mexican|north america|california|new york)\b/gi,
  /\b(?:latin america|south america|central america|caribbean|brazil|argentina|peru|colombia|chile|cuba|haiti|jamaica)\b/gi,
  /\b(?:europe|european|france|germany|spain|england|united kingdom|britain|italy|ukraine|poland|ireland|sweden|greece|london|paris)\b/gi,
  /\b(?:africa|african|kenya|egypt|ghana|nigeria|ethiopia|morocco|uganda|senegal|tanzania|nairobi)\b/gi,
  /\b(?:asia|asian|japan|china|india|korea|vietnam|pakistan|indonesia|thailand|bangladesh|philippines|iran|iraq|israel|palestine|tokyo)\b/gi,
  /\b(?:oceania|australia|new zealand|fiji|samoa|papua new guinea)\b/gi
];
const references = [
  /\b(?:wom[ae]n|girls?|female|she|her|hers|herself)\b/gi,
  /\b(?:m[ae]n|boys?|male|he|him|his|himself)\b/gi,
  /\bnon[- ]?binary\b/gi
];

function classify(text, patterns, labels) {
  const counts = patterns.map(pattern => text.match(pattern)?.length || 0);
  const peak = Math.max(...counts);
  if (!peak) return 'Unknown';
  if (counts.filter(count => count === peak).length > 1) return labels.at(-2);
  return labels[counts.indexOf(peak)];
}

export function analyze(text) {
  return {
    geographic_focus: classify(text, regions, categories.geographic_focus),
    gender_representation: classify(text, references, categories.gender_representation)
  };
}

export async function prepare(raw) {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text) throw new Error('No readable text found. Scanned images require OCR.');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return { fingerprint, sample: text.slice(0, 15000) };
}
