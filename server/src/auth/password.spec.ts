import { hashPassword, verifyPassword } from './password.js';

describe('password', () => {
  it('hashea la contraseña sin guardarla en texto plano', async () => {
    const hash = await hashPassword('secreto-123');

    expect(hash).not.toContain('secreto-123');
    expect(hash.startsWith('scrypt$')).toBe(true);
  });

  it('genera hashes distintos para la misma contraseña', async () => {
    const first = await hashPassword('secreto-123');
    const second = await hashPassword('secreto-123');

    expect(first).not.toBe(second);
  });

  it('verifica la contraseña correcta y rechaza la incorrecta', async () => {
    const hash = await hashPassword('secreto-123');

    await expect(verifyPassword('secreto-123', hash)).resolves.toBe(true);
    await expect(verifyPassword('otra-cosa', hash)).resolves.toBe(false);
  });

  it('rechaza hashes ausentes o con formato inválido', async () => {
    await expect(verifyPassword('secreto-123', null)).resolves.toBe(false);
    await expect(verifyPassword('secreto-123', '')).resolves.toBe(false);
    await expect(verifyPassword('secreto-123', 'bcrypt$abc$def')).resolves.toBe(
      false,
    );
    await expect(verifyPassword('secreto-123', 'scrypt$sin-hash')).resolves.toBe(
      false,
    );
  });
});
