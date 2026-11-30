import { renderHook, act, waitFor } from '@testing-library/react-native';
import useAsync from '../useAsync';

describe('useAsync', () => {
  it('carga datos automáticamente cuando immediate=true', async () => {
    const fn = jest.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() => useAsync(fn, { immediate: true }));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ ok: true });
    expect(result.current.error).toBeNull();
  });

  it('captura errores', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('fallo'));
    const { result } = renderHook(() => useAsync(fn, { immediate: true }));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.data).toBeNull();
  });

  it('no ejecuta al montar si immediate=false y permite run manual', async () => {
    const fn = jest.fn().mockResolvedValue('dato');
    const { result } = renderHook(() => useAsync(fn, { immediate: false }));

    expect(fn).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);

    await act(async () => { await result.current.run(); });
    expect(result.current.data).toBe('dato');
  });
});
