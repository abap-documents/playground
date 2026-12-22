import runtime from './html/node_modules/@abaplint/runtime/build/src/index.js';
globalThis.abap = new runtime.ABAP();
const {zabapdoc_cl_adoc_html: report} = await import('./html/node/output/project/zabapdoc_cl_adoc_html.clas.mjs');
const text = value => new abap.types.String().set(value);

export async function render({title, introduction, rows, footer}) {
  const table = report.ty_t_rows.clone();
  for (const [label, value] of rows) {
    table.append(report.ty_s_row.clone().setField('label', text(label)).setField('value', text(value)));
  }
  return (await report.report({title:text(title), introduction:text(introduction), rows:table, footer:text(footer)})).get();
}
