/**
 * @jest-environment jsdom
 */
import { watchInput } from '../src/content/observer';

jest.useFakeTimers();

test('calls callback with input text after debounce delay', () => {
  const el = document.createElement('textarea');
  document.body.appendChild(el);
  const cb = jest.fn();

  watchInput(el, cb, 400);
  el.value = 'hello world';
  el.dispatchEvent(new Event('input'));

  expect(cb).not.toHaveBeenCalled();
  jest.advanceTimersByTime(400);
  expect(cb).toHaveBeenCalledWith('hello world');
});

test('debounces rapid input — only calls once', () => {
  const el = document.createElement('textarea');
  document.body.appendChild(el);
  const cb = jest.fn();

  watchInput(el, cb, 400);
  el.value = 'a';
  el.dispatchEvent(new Event('input'));
  jest.advanceTimersByTime(100);
  el.value = 'ab';
  el.dispatchEvent(new Event('input'));
  jest.advanceTimersByTime(400);

  expect(cb).toHaveBeenCalledTimes(1);
  expect(cb).toHaveBeenCalledWith('ab');
});

test('does not call callback for empty input', () => {
  const el = document.createElement('textarea');
  document.body.appendChild(el);
  const cb = jest.fn();

  watchInput(el, cb, 400);
  el.value = '';
  el.dispatchEvent(new Event('input'));
  jest.advanceTimersByTime(400);

  expect(cb).not.toHaveBeenCalled();
});
