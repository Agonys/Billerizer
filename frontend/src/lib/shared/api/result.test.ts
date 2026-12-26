import { describe, expect, it } from 'vitest';
import { ApiError, unwrap } from './result.ts';

const failed = (error: unknown) => ({ error, response: new Response(null, { status: 400 }) });

describe('unwrap', () => {
  it('returns the data of a successful call', () => {
    expect(unwrap({ data: 'x', response: new Response() })).toBe('x');
  });

  it('throws with the status and the message of the API', () => {
    expect(() => unwrap(failed({ message: 'Nope' }))).toThrow(new ApiError(400, 'Nope'));
  });

  it('joins the messages of a validation error', () => {
    expect(() => unwrap(failed({ message: ['a', 'b'] }))).toThrow('a, b');
  });

  it('has a message for a body it does not know', () => {
    expect(() => unwrap(failed('<html>'))).toThrow('Something went wrong');
  });
});
