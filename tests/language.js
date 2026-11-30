import { expect } from 'chai';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { LANGUAGE_ID, registerLanguage } from '../src/language';

describe('Bluebell fillin syntax highlighting', () => {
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
});
