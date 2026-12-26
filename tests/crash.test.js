import { expect, test } from 'bun:test';
import { decodeCrash, describeError, enqueue, expected, QUEUE_LIMIT, scrub } from '../src/features/crash/report';

const fresh = () => decodeCrash(null, () => 'phone-1234');
const report = (at, extra = {}) => ({ at, install: 'phone-1234', version: '1.1.0', build: '10', platform: 'android', os: '', device: '', screen: '/', fatal: false, name: 'E', message: 'm', stack: 's', ...extra });

test('nothing of the user\'s is left in a report', () => {
  const text = scrub('someone@mail.com at https://x.supabase.co/rest/v1/a?token=abc 33.5731,-7.5898 plan-mj3k2-ab12 file:///data/user/0/app/secret.json eyJhbGciOi.abc.def سعيد بن محمد 1f0c3a52-0000-4000-8000-00000000000a');
  for (const secret of ['someone', 'token=abc', '33.57', '7.5898', 'mj3k2', '/data/user', 'eyJ', 'سعيد', '1f0c3a52']) expect(text).not.toContain(secret);
  expect(text).toContain('https://x.supabase.co/');
});
test('the stack keeps what finds the failure', () => {
  const error = new TypeError('x is not a function');
  error.stack = 'TypeError: x is not a function\n    at render (address at index.android.bundle:1:1234567)\n    at anonymous (address at index.android.bundle:1:99)';
  expect(describeError(error)).toEqual({ name: 'TypeError', message: 'x is not a function', stack: '    at render (address at index.android.bundle:1:1234567)\n    at anonymous (address at index.android.bundle:1:99)' });
  expect(describeError('plain').message).toBe('plain');
  expect(describeError(undefined).name).toBe('Error');
  expect(describeError({ message: 'x'.repeat(5000) }).message.length).toBeLessThanOrEqual(1000);
});
test('a lost connection is no crash', () => {
  expect(expected(new TypeError('Network request failed'))).toBe(true);
  expect(expected(Object.assign(new Error('x'), { kind: 'network' }))).toBe(true);
  expect(expected(new Error('undefined is not an object'))).toBe(false);
});
test('few reports wait, the same one once, and none when turned off', () => {
  let state = fresh();
  for (let i = 0; i < 15; i++) state = enqueue(state, report(i * 100_000, { message: `m${i}` }));
  expect(state.queue).toHaveLength(QUEUE_LIMIT);
  expect(state.queue.at(-1).message).toBe('m14');
  const again = enqueue(state, report(1_400_500, { message: 'm14' }));
  expect(again).toBe(state);
  expect(enqueue(state, report(1_400_500, { message: 'm14', fatal: true })).queue.at(-1).fatal).toBe(true);
  expect(enqueue({ ...fresh(), enabled: false }, report(1)).queue).toEqual([]);
});
test('the state is read back, or started afresh', () => {
  const state = enqueue(fresh(), report(1));
  expect(decodeCrash(JSON.stringify(state), () => 'other-1234')).toEqual(state);
  expect(decodeCrash('{', () => 'other-1234').install).toBe('other-1234');
  expect(decodeCrash(JSON.stringify({ ...state, enabled: false }), () => 'x').enabled).toBe(false);
});
