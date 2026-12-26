import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {render} from './public/runtime.mjs';

test('render text and rows without retaining prior data', async () => {
  const output = await render({title:'A & B',introduction:'<img>',rows:[['From','Hamburg'],['To','Cologne']],footer:'ACME'});
  assert.match(output,/A &amp; B.*&lt;img&gt;.*Hamburg.*Cologne.*ACME/);
  const empty = await render({title:'Next',introduction:'',rows:[],footer:''});
  assert.doesNotMatch(empty,/Hamburg|table|ACME/);
});

test('sample downloads and previews are present', () => {
  for (const file of ['letter.pdf','letter.png','docx.docx','docx.png','label.zpl','label-preview.svg','chart-svg.svg','einv.xml']) {
    assert.ok(readFileSync('public/files/' + file).length > 100);
  }
});

test('deployed source links match workflow inputs', () => {
  const versions=JSON.parse(readFileSync('.github/upstream.json'));
  const deploy=readFileSync('.github/workflows/deploy.yml','utf8');
  const app=readFileSync('public/app.mjs','utf8');
  const readme=readFileSync('README.md','utf8');
  for(const [repo,commit] of Object.entries(versions)){
    assert.ok(app.includes('/'+repo+'/blob/'+commit+'/src/'));
    assert.ok(deploy.includes('ref: '+commit));
    assert.ok(readme.includes('/'+repo+'/tree/'+commit));
    assert.ok(readme.includes('git -C '+repo.replace('abap-','')+' checkout '+commit));
  }
});
