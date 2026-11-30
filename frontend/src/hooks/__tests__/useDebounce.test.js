import { renderHook, act } from '@testing-library/react-native';
import useDebounce from '../useDebounce';

describe('useDebounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('devuelve el valor inicial de inmediato', () => {
    const { result } = renderHook(() => useDebounce('hola', 400));
    expect(result.current).toBe('hola');
  });

  it('no actualiza hasta que pasa el delay', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), {
      initialProps: { v: 'a' },
    });

    rerender({ v: 'ab' });
    expect(result.current).toBe('a'); // aún no ha pasado el tiempo

    act(() => { jest.advanceTimersByTime(400); });
    expect(result.current).toBe('ab');
  });
});
