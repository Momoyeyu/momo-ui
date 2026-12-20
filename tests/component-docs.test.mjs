import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as react from '../lib-dist/index.js';
import * as vue from '../lib-dist/vue.js';

const interactive = new Set(['Button', 'IconButton', 'Switch', 'Slider', 'Select', 'Checkbox', 'Pagination', 'Field', 'Combobox', 'Dialog', 'Panel', 'ClockFace']);
const names = [...new Set([...Object.keys(react), ...Object.keys(vue)])].sort();

test('each public component has its own discoverable document', async () => {
  const homepage = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
  for (const name of names) {
    assert.match(name, /^[A-Z][A-Za-z0-9]*$/);
    const slug = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    const html = await readFile(new URL('../dist/components/' + slug + '/index.html', import.meta.url), 'utf8');
    assert.ok(homepage.includes('/components/' + slug + '/"'), name + ' is in the catalog');
    assert.ok(html.includes('<h1>' + name + '</h1>'), name + ' is the page title');
    for (const heading of ['example', 'usage', 'api']) assert.ok(html.includes('id="' + heading + '"'), name + ': ' + heading);
    assert.equal(html.includes('<astro-island '), interactive.has(name), name + ' hydration');
  }
});

import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
const noop = () => {};

test('paper and unstyled variants preserve native input and button semantics', () => {
  assert.equal(render(h(react.Button, {variant:'bare', className:'sky'}, 'momo')), '<button type="button" class="sky">momo</button>');
  const sw=render(h(react.Switch,{label:'Lights',checked:true,variant:'paper',onChange:noop}));
  assert.match(sw,/role="switch"/);
  assert.match(sw,/aria-checked="true"/);
  assert.match(sw,/data-material="paper"/);
  const slider=render(h(react.Slider,{label:'Voice',value:102,onChange:noop,variant:'paper'}));
  assert.match(slider,/aria-valuetext="100%"/);
  assert.match(slider,/--momo-level:100%/);
  assert.match(render(h(react.Checkbox,{disabled:true,defaultChecked:true})),/type="checkbox"/);
});

test('pagination never renders a redundant single-page control',()=>{
  const props={previousLabel:'上一页',nextLabel:'下一页',onChange:noop,page:1};
  for (const pages of [0,1]) assert.equal(render(h(react.Pagination,{...props,pages})), '');
  assert.match(render(h(react.Pagination,{...props,pages:3})),/>2 \/ 3</);
});

test('select and dialog have static accessible names and do not require a document for rendering',()=>{
  const select=render(h(react.Select,{label:'Language',options:[{label:'English',value:'en'}],value:'en',onChange:noop}));
  assert.match(select,/aria-label="Language · English"/);
  const dialog=render(h(react.Dialog,{open:true,label:'Note',mode:'overlay',onClose:noop,describedBy:'details'}));
  assert.match(dialog,/aria-modal="true"/);
  assert.match(dialog,/aria-describedby="details"/);
  assert.equal(render(h(react.Dialog,{open:false,label:'Note',mode:'overlay',onClose:noop})), '');
});

import {createSSRApp, h as vnode} from 'vue';
import {renderToString} from 'vue/server-renderer';

test('the same bookmark has the same meaning on both renderers',async()=>{
  for (const label of ['Pinned',undefined]) {
    const node = render(h(react.PaperBookmark,{label}));
    const app = createSSRApp({render:()=>vnode(vue.PaperBookmark,{label})});
    const html = await renderToString(app);
    for (const output of [node,html]) {
      assert.match(output,/momo-bookmark/);
      if (label) assert.match(output,/role="img" aria-label="Pinned"/);
      else assert.match(output,/aria-hidden="true"/);
    }
  }
});
