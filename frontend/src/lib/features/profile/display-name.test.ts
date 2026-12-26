import { describe, expect, it } from 'vitest';
import { displayNameProblem } from './display-name.ts';

describe('displayNameProblem', () => {
  it('accepts a name of 40 characters with spaces around it', () => {
    expect(displayNameProblem(` ${'a'.repeat(40)} `)).toBeNull();
  });

  it('counts an emoji as one character', () => {
    expect(displayNameProblem('🦊'.repeat(40))).toBeNull();
  });

  it('refuses a blank name', () => {
    expect(displayNameProblem('   ')).toBe('Enter a name.');
  });

  it('refuses 41 characters', () => {
    expect(displayNameProblem('a'.repeat(41))).toBe('Use at most 40 characters.');
  });
});
