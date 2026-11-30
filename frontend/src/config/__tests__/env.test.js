import { resolveMediaUrl, API_URL, API_HOST } from '../env';

describe('config/env', () => {
  it('API_URL debe terminar en /api', () => {
    expect(API_URL).toBe(`${API_HOST}/api`);
  });

  it('devuelve null cuando no hay ni url ni path', () => {
    expect(resolveMediaUrl(null, null)).toBeNull();
    expect(resolveMediaUrl(undefined, undefined)).toBeNull();
  });

  it('respeta una URL absoluta ya existente', () => {
    const abs = 'https://cdn.gigsfy.com/foto.jpg';
    expect(resolveMediaUrl(abs, null)).toBe(abs);
  });

  it('prefija el host cuando recibe una ruta relativa con file_url', () => {
    expect(resolveMediaUrl('/storage/foto.jpg', null)).toBe(`${API_HOST}/storage/foto.jpg`);
  });

  it('construye la ruta /storage a partir de file_path', () => {
    expect(resolveMediaUrl(null, 'media/foto.jpg')).toBe(`${API_HOST}/storage/media/foto.jpg`);
  });
});
