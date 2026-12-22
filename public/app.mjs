import {render} from './runtime.mjs';
const get = id => document.getElementById(id);
const form = get('inputs');
const files = [
  ['HTML','Dispatch email'],
  ['PDF','Business letter','letter','letter.pdf','letter.png'],
  ['Word','Order confirmation','docx','docx.docx','docx.png'],
  ['ZPL','Shipping label','label','label.zpl','label-preview.svg'],
  ['SVG','Quarterly revenue','chart','chart-svg.svg','chart-svg.svg'],
  ['XML','E-invoice','einv','einv.xml']
];
let active, url, revision = 0;
const literal = value => '`' + value.replaceAll('`','``') + '`';
async function update() {
  const request = ++revision;
  const [type,title,topic,file,image] = active;
  if (url) URL.revokeObjectURL(url);
  const link = get('download');
  link.hidden = true;
  get('paper').replaceChildren();
  form.hidden = Boolean(file);
  get('heading').textContent = title;
  get('mode').textContent = file ? 'Generated sample' : 'Live · transpiled ABAP';
  get('status').textContent = 'Loading…';
  let preview;
  if (file) {
    const name = 'zabapdoc_cl_adoc_smp_' + topic;
    get('source').href = 'https://github.com/abap-documents/samples/blob/6882626638b9c37581a92340ab48d7d4c6a38f11/src/' + name + '.clas.abap';
    get('code').textContent = 'DATA(result) = ' + name + '=>' + (type === 'SVG' ? 'svg' : 'run') + '( ).';
    link.href = 'files/' + file;
    link.download = file;
    if (image) {
      preview = document.createElement('img');
      preview.src = 'files/' + image;
      preview.alt = title;
    } else {
      preview = document.createElement('pre');
      const response = await fetch(link.href);
      if (!response.ok) throw Error();
      preview.textContent = await response.text();
    }
  } else {
    const data = Object.fromEntries(new FormData(form));
    data.rows = [['From',data.origin],['To',data.destination]];
    get('source').href = 'https://github.com/abap-documents/abap-html/blob/08fec22b018d16969fa179dcb5e33d76b79c456b/src/zabapdoc_cl_adoc_html.clas.abap';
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
    const html = '<!doctype html><meta charset="utf-8"><title>Dispatch</title><body style="margin:7%">' + fragment;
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
  get('status').textContent = ['PDF','Word'].includes(type) ? 'First page' : 'Preview';
}
function refresh() {
  update().catch(() => { get('status').textContent = 'Could not load preview. Try again.'; });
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
form.oninput = refresh;
form.onreset = () => setTimeout(refresh,0);
form.onsubmit = event => event.preventDefault();
document.querySelector('nav button').click();
