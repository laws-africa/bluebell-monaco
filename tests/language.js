import { expect } from 'chai';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { LANGUAGE_ID, registerLanguage } from '../src/language';

describe('Bluebell inline syntax highlighting', () => {
  let originalMonaco;

  before(() => {
    originalMonaco = window.monaco;
    window.monaco = monaco;
    registerLanguage();
  });

  after(() => {
    window.monaco = originalMonaco;
  });

  function tokenAt (line, offset) {
    const tokens = monaco.editor.tokenize(line, LANGUAGE_ID)[0];
    return tokens.filter(token => token.offset <= offset).pop().type;
  }

  it('recognises empty, sized and nested fields as ordinary named inlines', () => {
    for (const line of ['{{fillin}}', '{{fillin{width 3em}}}', '{{fillin.required{width 8em} Name}}']) {
      expect(tokenAt(line, 0)).to.equal('keyword.bluebell');
    }
    const nested = '{{fillin **Name** {{fillin{width 3em}}} tail}}';
    expect(tokenAt(nested, nested.indexOf('{{fillin', 1))).to.equal('keyword.bluebell');
    expect(tokenAt(nested, nested.indexOf('**'))).to.equal('inline.bold.bluebell');
    expect(tokenAt(nested, nested.indexOf('width'))).to.equal('number.bluebell');
  });

  it('keeps the standard inline prefix behaviour and lowercase spelling', () => {
    expect(tokenAt('{{fillinName}}', 0)).to.equal('keyword.bluebell');
    for (const line of ['{{FILLIN}}', '{{fillIn}}']) {
      expect(tokenAt(line, 2)).not.to.equal('keyword.bluebell');
    }
  });

  it('highlights named inline classes and attributes only after a valid marker', () => {
    for (const tag of ['ref', 'b', 'i', 'u', 'sub', 'sup', 'remark']) {
      const line = `{{${tag}.note{status translated} content}} tail`;
      expect(tokenAt(line, 2), line).to.equal('keyword.bluebell');
      expect(tokenAt(line, line.indexOf('.note')), line).to.equal('string.bluebell');
      expect(tokenAt(line, line.indexOf('status')), line).to.equal('number.bluebell');
      expect(tokenAt(line, line.indexOf('tail')), line).to.equal('');
    }
    for (const line of ['{{reference}}', '{{remarkable}}', '{{bold}}', '{{ref literal}}', '{{subtext}}']) {
      expect(tokenAt(line, 2), line).not.to.equal('keyword.bluebell');
    }
  });

  it('styles named formatting until its own closing braces', () => {
    for (const [tag, style] of [['b', 'bold'], ['i', 'italic'], ['u', 'underline']]) {
      const line = `{{${tag}.note text {{term nested}} more}} tail`;
      expect(tokenAt(line, line.indexOf('text'))).to.equal(`inline.${style}.bluebell`);
      expect(tokenAt(line, line.indexOf('more'))).to.equal(`inline.${style}.bluebell`);
      expect(tokenAt(line, line.indexOf('tail'))).to.equal('');
    }
  });

  it('keeps a typed remark around a nested reference and across a line break', () => {
    const text = '{{remark{type translation} See {{ref.local{href #sec_1|status translated} section 1}} here\ncontinued}} tail';
    expect(tokenAt(text, text.indexOf('See'))).to.equal('comment.remark.bluebell');
    expect(tokenAt(text, text.indexOf('ref'))).to.equal('keyword.bluebell');
    expect(tokenAt(text, text.indexOf('href'))).to.equal('number.bluebell');
    expect(tokenAt(text, text.indexOf('here'))).to.equal('comment.remark.bluebell');
    const next = monaco.editor.tokenize(text, LANGUAGE_ID)[1];
    expect(next[0].type).to.equal('comment.remark.bluebell');
    expect(next[next.length - 1].type).to.equal('');
  });

  it('highlights both parts of nested bold and stops after the outer closing marker', () => {
    const line = '****Notice**s** tail';
    expect(tokenAt(line, line.indexOf('Notice'))).to.equal('inline.bold.bluebell');
    expect(tokenAt(line, line.indexOf('s'))).to.equal('inline.bold.bluebell');
    expect(tokenAt(line, line.indexOf('tail'))).to.equal('');
    expect(tokenAt('**** plain', 5)).to.equal('');
    const siblings = '**one****two** tail';
    expect(tokenAt(siblings, siblings.indexOf('two'))).to.equal('inline.bold.bluebell');
    expect(tokenAt(siblings, siblings.indexOf('tail'))).to.equal('');
  });
});
