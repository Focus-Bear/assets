const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');

// The page refreshes its countdown and links once a second.
const REFRESH_WAIT_MS = 1200;
const LESSON_MINUTES_LEFT = 35;
const BLOCKED_URL = 'https://www.youtube.com/watch?v=r1917rev';
const SAVE_FOR_LATER_ID = 'save_page_url_btn';

function render(params) {
  const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), {
    url: `http://127.0.0.1:8766/focus-block.html?${new URLSearchParams(params)}`,
    runScripts: 'outside-only',
  });
  dom.window.localStorage.setItem('is_intro_showed', 'DONE');
  for (const script of ['moment_2.29.1.min.js', 'utils.js', 'locale.js', 'constant.js',
    'messages.js', 'init.js', 'main.js', 'intro.js', 'confirmation.modal.js', 'focus_verify_modal.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', script), 'utf8'), dom.getInternalVMContext(), { filename: script });
  }
  return dom;
}

function lessonParams(extra) {
  const end = new Date(Date.now() + LESSON_MINUTES_LEFT * 60 * 1000).toISOString();
  return { old_url: BLOCKED_URL, focus_mode: 'Year 9 History', focus_mode_intention: 'Year 9 History',
    focus_mode_end_time: end, ...extra };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

for (const [lang, need, lesson] of [['en', 'I need this for my task', /end of the lesson/],
  ['es', 'Necesito esto para mi tarea', /final de la clase/]]) {
  test(`a class session's ${lang} page talks about the lesson and has no way back to the page`, async () => {
    const dom = render(lessonParams({ class_session: '1', lang }));
    try {
      await wait(REFRESH_WAIT_MS);
      const doc = dom.window.document;
      assert.equal(doc.getElementById('cuddlyBearBtn').textContent, need);
      assert.match(doc.getElementById('focusAdditionalInfo').textContent, lesson);
      assert.equal(doc.getElementById('originalUrl').style.display, 'none');
      assert.equal(doc.getElementById(SAVE_FOR_LATER_ID), null, 'no personal to-do from a class block');
    } finally { dom.window.close(); }
  });
}

test('a focus session page without the parameter keeps its link and wording', async () => {
  const dom = render(lessonParams({}));
  try {
    await wait(REFRESH_WAIT_MS);
    const doc = dom.window.document;
    assert.equal(doc.getElementById('cuddlyBearBtn').textContent, 'Oops I actually need this - unblock it for me');
    assert.match(doc.getElementById('focusAdditionalInfo').textContent, /end of your focus session/);
    assert.equal(doc.getElementById('originalUrl').style.display, 'inline-block');
    assert.notEqual(doc.getElementById(SAVE_FOR_LATER_ID), null);
  } finally { dom.window.close(); }
});
