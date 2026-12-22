import {Buffer} from 'buffer';
import {unzipSync,strFromU8} from 'fflate';
globalThis.Buffer = Buffer;
await import('./samples/node/output/init.mjs');
const data = abap.Classes.ZABAPDOC_CL_ADOC_SMP_DATA;
const seller = data.seller.bind(data);
const buyer = data.buyer.bind(data);
export async function generate(topic,from,to) {
  function party(fn,name) {
    return async args=>{
      const result = await fn(args);
      result.get().name.set(name);
      return result;
    };
  }
  data.seller = party(seller,from);
  data.buyer = party(buyer,to);
  try {
    const example = abap.Classes['ZABAPDOC_CL_ADOC_SMP_'+topic.toUpperCase()];
    const output = await example[topic==='chart'?'svg':'run']();
    const bytes = output instanceof abap.types.XString ? Buffer.from(output.get(),'hex') : Buffer.from(output.get(),'utf8');
    let preview;
    if(topic==='docx') preview = strFromU8(unzipSync(bytes)['word/document.xml']);
    else if(topic==='label') preview = (await example.preview()).get();
    else if(topic!=='letter') preview = bytes.toString('utf8');
    let findings;
    if(topic==='einv') {
      const validation = await abap.Classes.ZABAPDOC_CL_ADOC_EINV.validate({xml:output});
      findings = validation.array().map(row=>row.get().rule.get()+' '+row.get().text.get());
    }
    return {bytes,preview,findings};
  } finally {
    data.seller = seller;
    data.buyer = buyer;
  }
}
