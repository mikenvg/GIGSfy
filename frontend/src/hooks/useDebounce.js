import { useEffect, useState } from 'react';

/**
 * Devuelve una versión "retardada" de un valor. Útil para búsquedas:
 * evita disparar una petición en cada pulsación de tecla.
 *
 * @param {*} value  Valor a retardar.
 * @param {number} delay  Milisegundos de espera (por defecto 400).
 */
export default function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
