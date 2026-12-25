import { containsPattern } from './search.js';

describe('containsPattern', () => {
  it('wraps the text', () => {
    expect(containsPattern('rent')).toBe('%rent%');
  });

  it('escapes LIKE wildcards', () => {
    expect(containsPattern('50%_\\')).toBe('%50\\%\\_\\\\%');
  });
});
