import { local, request, save } from './dashboard/data.js';
import { analyze, prepare } from './analysis.js';

const el = id => document.getElementById(id);
const group = el('group');
const scan = el('scan');
const status = el('status');
const file = el('file');
const ai = el('useAI');
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const storage = chrome.storage.local;
const { groupId = '' } = await storage.get('groupId');
group.value = groupId;
el('mode').textContent = local ? 'This browser' : 'Shared group';
el('ai').hidden = local;
ai.onchange = () => el('code').hidden = !ai.checked;

async function showGroup(id) {
  scan.disabled = !id;
  el('link').hidden = !id;
  el('link').href = 'dashboard/index.html?g=' + encodeURIComponent(id);
  const key = 'last:' + id;
  const last = (await storage.get(key))[key];
  el('last').hidden = !last;
  if (last) {
    el('title').textContent = last.title;
    el('geo').textContent = 'Geography · ' + last.analysis.geographic_focus;
    el('gender').textContent = 'Gender · ' + last.analysis.gender_representation;
  }
}
await showGroup(groupId);
group.oninput = () => {
  scan.disabled = true;
  el('last').hidden = el('link').hidden = true;
  status.textContent = 'Save the group before scanning.';
};
el('settings').onsubmit = async event => {
  event.preventDefault();
  const groupId = group.value;
  await storage.set({ groupId });
  await showGroup(groupId);
  status.textContent = 'Group saved.';
};

async function pdfText(source) {
  const pdf = await import('./vendor/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('vendor/pdf.worker.min.mjs');
  const task = pdf.getDocument({ ...source, isEvalSupported: false });
  try {
    const doc = await task.promise;
    let text = '';
    for (let i = 1; i <= doc.numPages && text.length < 15000; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map(item => item.str).join(' ') + '\n';
    }
    return text;
  } finally {
    await task.destroy();
  }
}

async function readPage() {
  if (/^https?:/.test(tab?.url)) {
    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        if (document.contentType === 'application/pdf') return null;
        return { title: document.title, text: document.body.innerText };
      }
    }).catch(() => []);
    if (result) return result;
    if (/\.pdf(?:$|[?#])/i.test(tab.url)) {
      return { title: tab.title, text: await pdfText({ url: tab.url }) };
    }
  }
  throw new Error('Open a regular web page or choose a downloaded PDF.');
}

async function run(upload) {
  if (scan.disabled) {
    status.textContent = 'Save a group first.';
    return;
  }
  const id = group.value;
  const useAI = !local && ai.checked;
  scan.disabled = file.disabled = group.disabled = el('settings').querySelector('button').disabled = true;
  status.textContent = 'Scanning… Keep this window open.';
  try {
    const { text, title } = upload
      ? { text: await pdfText({ data: await upload.arrayBuffer() }), title: upload.name }
      : await readPage();
    const { sample, fingerprint } = await prepare(text);
    const analysis = useAI
      ? (await request('/functions/v1/analyze-document', { documentText: sample, code: el('code').value })).analysis
      : analyze(sample);
    await save(id, fingerprint, analysis);
    await storage.set({ ['last:' + id]: { title: title || 'Untitled', analysis } });
    await showGroup(id);
    status.textContent = 'Saved to ' + id + (useAI ? ' · AI' : ' · Keyword scan');
  } catch (error) {
    status.textContent = error.message + (upload ? '' : ' For PDFs, try Choose a PDF.');
  } finally {
    scan.disabled = file.disabled = group.disabled = el('settings').querySelector('button').disabled = false;
    file.value = '';
  }
}
scan.onclick = () => run();
file.onchange = () => file.files.length && run(file.files[0]);
