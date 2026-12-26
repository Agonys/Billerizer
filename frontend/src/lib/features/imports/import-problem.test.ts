import { describe, expect, it } from 'vitest';
import { ApiError } from '#lib/shared/api/result.ts';
import { importProblem, MAX_FILE_BYTES, selectionProblem } from './import-problem.ts';

const refused = (message: string, status = 400) => importProblem(new ApiError(status, message));

describe('importProblem', () => {
  it('explains what is wrong with a file', () => {
    expect(refused('The file is not a HAR file')).toContain('.har');
    expect(
      refused('The file has no transaction history responses: export the HAR with content'),
    ).toContain('with content');
  });

  it('says what to do about another currency', () => {
    const problem = refused("The file has transactions in another currency than the account's EUR");

    expect(problem).toContain('EUR');
    expect(problem).toContain('Choose an account');
  });

  it('names the size limit', () => {
    expect(refused('File too large', 413)).toContain('25 MB');
  });

  it('shows other refusals as the API words them', () => {
    expect(refused('A number is too large')).toBe('A number is too large');
  });

  it('asks to check the history when the outcome is unknown', () => {
    expect(refused('Internal server error', 500)).toContain('history');
    expect(importProblem(new TypeError('Failed to fetch'))).toContain('history');
  });
});

describe('selectionProblem', () => {
  const file = new File(['{}'], 'bank.har');

  it('wants a file and an account', () => {
    expect(selectionProblem(undefined, 'id')).toBe('Choose a file.');
    expect(selectionProblem(file, '')).toContain('account');
    expect(selectionProblem(file, 'id')).toBeNull();
  });

  it('refuses a file over the limit before uploading it', () => {
    const big = new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'bank.har');

    expect(selectionProblem(big, 'id')).toContain('25 MB');
  });
});
