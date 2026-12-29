import {render} from './runtime.mjs';
const get = id => document.getElementById(id);
const form = get('inputs');
const files = [
  ['HTML','Dispatch email'],
  ['PDF','Business letter','letter','letter.pdf'],
  ['Word','Order confirmation','docx','docx.docx'],
  ['ZPL','Shipping label','label','label.zpl'],
  ['SVG','Quarterly revenue','chart','chart-svg.svg'],
  ['XML','E-invoice','einv','einv.xml']
];
let active, url, imageURL, revision = 0;
const parties = get('parties');
let queue = Promise.resolve();
const types = {PDF:'application/pdf',Word:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',ZPL:'text/plain',SVG:'image/svg+xml',XML:'application/xml'};
// the standard fonts of a PDF hold the characters of Windows-1252, abap-pdf prints any other as ?
const latin = new Set(new TextDecoder('windows-1252').decode(Uint8Array.from({length:224},(_,i) => i + 32)));
const literal = value => '`' + value.replaceAll('`','``') + '`';
async function update() {
  const request = ++revision;
  const [type,title,topic,file] = active;
  if (imageURL) URL.revokeObjectURL(imageURL);
  parties.hidden = !file;
  if (url) URL.revokeObjectURL(url);
  const link = get('download');
  link.hidden = true;
  get('paper').replaceChildren();
  form.hidden = Boolean(file);
  get('heading').textContent = title;
  get('mode').textContent = 'Live · transpiled ABAP';
  get('status').textContent = 'Loading…';
  let preview, validation;
  if (file) {
    const name = 'zabapdoc_cl_adoc_smp_' + topic;
    get('source').href = 'https://github.com/abap-documents/samples/blob/e346097fb730b0baaffa147ef551a7a55b62de84/src/' + name + '.clas.abap';
    get('code').textContent = 'DATA(result) = ' + name + '=>' + (type === 'SVG' ? 'svg' : 'run') + '( ).';
    const input = parties.elements.values.value.trim();
    const match = /^DATA\(seller\)\s*=\s*`([^`\r\n]{1,22})`\.\s*DATA\(buyer\)\s*=\s*`([^`\r\n]{1,22})`\.$/i.exec(input);
    if (!match || !match[1].trim() || !match[2].trim()) {
      get('status').textContent = 'Keep both DATA lines and enter two names of 1–22 characters.';
      return;
    }
    const {generate} = await import('./examples.mjs');
    if (request !== revision) return;
    const job = queue.then(() => generate(topic,match[1],match[2]));
    queue = job.catch(() => {});
    const result = await job;
    if (request !== revision) return;
    link.href = url = URL.createObjectURL(new Blob([result.bytes],{type:types[type]}));
    link.download = file;
    if (type === 'PDF') {
      preview = document.createElement('iframe');
      preview.title = title;
      preview.src = url;
      preview.style.height = '70vh';
      const missing = [...new Set(match[1] + match[2])].filter(char => !latin.has(char));
      if (missing.length) validation = 'Preview · the font of this sample has no ' + missing.join(', ') + ': printed as ?';
    } else if (type === 'ZPL' || type === 'SVG') {
      preview = document.createElement('img');
      preview.src = imageURL = URL.createObjectURL(new Blob([result.preview],{type:'image/svg+xml'}));
      preview.alt = title;
    } else if (type === 'Word') {
      preview = document.createElement('div');
      preview.className = 'word';
      const xml = new DOMParser().parseFromString(result.preview,'application/xml');
      const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
      for (const child of xml.getElementsByTagNameNS(ns,'body')[0].children) {
        if (child.localName === 'tbl') {
          const table = document.createElement('table');
          for (const row of child.getElementsByTagNameNS(ns,'tr')) {
            const tr = table.insertRow();
            for (const cell of row.getElementsByTagNameNS(ns,'tc')) tr.insertCell().textContent = cell.textContent;
          }
          preview.append(table);
        } else if(child.localName === 'p') {
          const paragraph = document.createElement('p');
          const parts = Array.from(child.getElementsByTagNameNS(ns,'r')).flatMap(run => Array.from(run.children));
          paragraph.textContent = parts.map(el => ({t:el.textContent,br:'\n',tab:'\t'})[el.localName] ?? '').join('');
          preview.append(paragraph);
        }
      }
    } else {
      preview = document.createElement('pre');
      validation = 'ABAP checks · ' + result.findings.length + (result.findings.length === 1 ? ' finding' : ' findings');
      preview.textContent = [...result.findings,result.preview].join('\n');
    }
  } else {
    const data = Object.fromEntries(new FormData(form));
    data.rows = [['From',data.origin],['To',data.destination]];
    get('source').href = 'https://github.com/abap-documents/abap-html/blob/f7dd8a46cb51441ecd129fab6e18273b59668f72/src/zabapdoc_cl_adoc_html.clas.abap';
    get('code').textContent = [
      'DATA(html) = zabapdoc_cl_adoc_html=>report(',
      '  title = ' + literal(data.title),
      '  introduction = ' + literal(data.introduction),
      '  rows = VALUE #(',
      ...data.rows.map(([key,value]) => '    ( label = ' + literal(key) + ' value = ' + literal(value) + ' )'),
      '  )','  footer = ' + literal(data.footer) + ' ).'
    ].join('\n');
    const fragment = await render(data);
    if (request !== revision) return;
    const html = '<!doctype html><html lang="en"><meta charset="utf-8"><title>Dispatch</title><body style="margin:7%">' + fragment;
    preview = document.createElement('iframe');
    preview.setAttribute('sandbox','');
    preview.title = title;
    preview.srcdoc = html;
    link.href = url = URL.createObjectURL(new Blob([html], {type:'text/html'}));
    link.download = 'dispatch.html';
  }
  if (request !== revision) return;
  get('paper').replaceChildren(preview);
  link.hidden = false;
  link.textContent = 'Download ' + type;
  get('status').textContent = validation || (type === 'Word' ? 'Content preview' : 'Preview');
}
function refresh() {
  const request = revision + 1;
  update().catch(() => {
    // a failure of an outdated request says nothing about the preview now shown
    if (request === revision) get('status').textContent = 'Could not load preview. Try again.';
  });
}
for (const item of files) {
  const button = document.createElement('button');
  button.textContent = item[0];
  button.onclick = () => {
    active = item;
    for (const other of document.querySelectorAll('nav button')) other.setAttribute('aria-pressed', other === button);
    refresh();
  };
  document.querySelector('nav').append(button);
}
parties.onsubmit = event => {event.preventDefault();refresh();};
parties.onreset = () => setTimeout(refresh,0);
parties.oninput = () => {revision++;get('download').hidden=true;get('status').textContent='Run to apply changes';};
form.oninput = refresh;
form.onreset = () => setTimeout(refresh,0);
form.onsubmit = event => event.preventDefault();
document.querySelector('nav button').click();
