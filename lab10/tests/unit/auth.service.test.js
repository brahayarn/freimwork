import { describe, it, expect, vi, beforeEach } from 'vitest';
import argon2 from 'argon2';
import { createAuthService } from '#services/auth.service';

function makeRepo() {
  const store = new Map();
  let nextId = 1;
  return {
    store,
    findByEmail: vi.fn(async (email) => store.get(email) ?? null),
    findById: vi.fn(async (id) => {
      for (const user of store.values()) if (user.id === Number(id)) return user;
      return null;
    }),
    create: vi.fn(async ({ email, password }) => {
      const id = nextId++;
      const user = { id, email, password };
      store.set(email, user);
      return { id, email };
    }),
  };
}

describe('createAuthService', () => {
  let repo;
  let service;

  beforeEach(() => {
    repo = makeRepo();
    service = createAuthService(repo);
  });

  it('register() hashes password via argon2 and never returns it', async () => {
    const result = await service.register({ email: 'a@b.com', password: 'secret123' });
    expect(result).toEqual({ id: 1, email: 'a@b.com' });
    expect(result.password).toBeUndefined();

    const stored = repo.store.get('a@b.com');
    expect(stored.password).not.toBe('secret123');
    expect(stored.password.startsWith('$argon2')).toBe(true);
  });

  it('register() rejects duplicate email with statusCode 409', async () => {
    await service.register({ email: 'a@b.com', password: 'secret123' });
    await expect(
      service.register({ email: 'a@b.com', password: 'other-secret' })
    ).rejects.toMatchObject({ statusCode: 409, message: /already registered/i });
  });

  it('verifyCredentials() returns sanitized user on correct password', async () => {
    await service.register({ email: 'a@b.com', password: 'secret123' });
    const user = await service.verifyCredentials({ email: 'a@b.com', password: 'secret123' });
    expect(user).toEqual({ id: 1, email: 'a@b.com' });
  });

  it('verifyCredentials() returns null on wrong password', async () => {
    await service.register({ email: 'a@b.com', password: 'secret123' });
    const user = await service.verifyCredentials({ email: 'a@b.com', password: 'WRONG' });
    expect(user).toBeNull();
  });

  it('verifyCredentials() returns null on unknown email', async () => {
    const user = await service.verifyCredentials({ email: 'nobody@b.com', password: 'x' });
    expect(user).toBeNull();
  });

  it('getUserById() returns sanitized user', async () => {
    await service.register({ email: 'a@b.com', password: 'secret123' });
    const user = await service.getUserById(1);
    expect(user).toEqual({ id: 1, email: 'a@b.com' });
    expect(user.password).toBeUndefined();
  });

  it('getUserById() returns null for missing user', async () => {
    expect(await service.getUserById(404)).toBeNull();
  });

  it('argon2.verify accepts the stored hash directly', async () => {
    await service.register({ email: 'a@b.com', password: 'topsecret' });
    const stored = repo.store.get('a@b.com');
    expect(await argon2.verify(stored.password, 'topsecret')).toBe(true);
    expect(await argon2.verify(stored.password, 'NOPE')).toBe(false);
  });
});
