import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Gestiona el ciclo de vida de una operación asíncrona (típicamente una
 * petición a la API), exponiendo estados de carga, error y datos, además
 * de una función `run` para reejecutarla (p. ej. en un botón "Reintentar").
 *
 * @param {Function} asyncFn  Función async que devuelve los datos.
 * @param {object}   options
 * @param {boolean}  options.immediate  Ejecutar al montar (por defecto true).
 * @param {Array}    options.deps       Dependencias que reejecutan la función.
 *
 * @returns {{ data:any, loading:boolean, error:any, run:Function, setData:Function }}
 */
export default function useAsync(asyncFn, { immediate = true, deps = [] } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const run = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    try {
      const result = await asyncFn(...args);
      if (mounted.current) setData(result);
      return result;
    } catch (err) {
      if (mounted.current) setError(err);
      throw err;
    } finally {
      if (mounted.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (immediate) {
      run().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, run, setData };
}
