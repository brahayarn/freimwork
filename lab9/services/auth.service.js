import argon2 from 'argon2';

function toPublicUser(user) {
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
}

export function createAuthService(userRepo) {
  return {
    async register({ email, password }) {
      const existing = await userRepo.findByEmail(email);
      if (existing) {
        const err = new Error('Email already registered');
        err.statusCode = 409;
        throw err;
      }
      const hash = await argon2.hash(password);
      const created = await userRepo.create({ email, password: hash });
      return toPublicUser(created);
    },

    async verifyCredentials({ email, password }) {
      const user = await userRepo.findByEmail(email);
      if (!user) return null;
      const ok = await argon2.verify(user.password, password);
      if (!ok) return null;
      return toPublicUser(user);
    },

    async getUserById(id) {
      const user = await userRepo.findById(id);
      return toPublicUser(user);
    },
  };
}
