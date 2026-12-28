import { categories, groupRows, local } from './data.js';

const group = new URLSearchParams(location.search).get('g');
const meta = document.querySelector('#meta');
document.querySelector('#mode').textContent = local ? 'This browser' : 'Shared group';
document.querySelector('#group').value = group || '';

function node(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

async function render() {
  if (!group) {
    meta.textContent = 'Enter your group ID to view its scans.';
    return;
  }
  document.querySelector('#title').textContent = group;
  meta.textContent = 'Loading scans…';
  try {
    const rows = await groupRows(group);
    const total = rows.reduce((sum, row) => sum + Number(row.n ?? 1), 0);
    meta.textContent = total ? total + (total === 1 ? ' document' : ' documents') : 'No scans yet. Scan a page or PDF from the extension.';
    if (!total) return;
    for (const [key, labels] of Object.entries(categories)) {
      const panel = node('section', '');
      panel.append(node('h2', key === 'geographic_focus' ? 'Geographic focus' : 'Gender references'));
      for (const label of labels) {
        const count = rows.filter(row => row[key] === label).reduce((sum, row) => sum + Number(row.n ?? 1), 0);
        const bar = node('meter', '');
        bar.max = total;
        bar.value = count;
        bar.setAttribute('aria-label', label);
        const line = node('div', '');
        line.className = 'row';
        line.append(node('span', label), node('b', count + ' · ' + Math.round(count / total * 100) + '%'));
        panel.append(line, bar);
      }
      document.querySelector('#charts').append(panel);
    }
  } catch (error) {
    meta.textContent = error.message;
  }
}
render();
