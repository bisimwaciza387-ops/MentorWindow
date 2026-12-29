import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({ hash: jest.fn(), compare: jest.fn() }));

describe('AuthService', () => {
  let service: AuthService;
  let users: { exists: jest.Mock; create: jest.Mock; findOne: jest.Mock };
  let jwt: { signAsync: jest.Mock };

  beforeEach(() => {
    users = { exists: jest.fn(), create: jest.fn(), findOne: jest.fn() };
    jwt = { signAsync: jest.fn().mockResolvedValue('signed-token') };
    service = new AuthService(users as never, jwt as unknown as JwtService);
    jest.clearAllMocks();
    jwt.signAsync.mockResolvedValue('signed-token');
  });

  it('hashes the password and returns a safe user at registration', async () => {
    users.exists.mockResolvedValue(null);
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
    users.create.mockResolvedValue({ id: 'user-1', name: 'Learner', email: 'a@example.org', role: 'learner' });

    const result = await service.register({ name: 'Learner', email: 'A@example.org', password: 'password123', role: 'learner' });

    expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12);
    expect(users.create).toHaveBeenCalledWith(expect.objectContaining({ email: 'a@example.org', passwordHash: 'hashed' }));
    expect(result).toEqual({ accessToken: 'signed-token', user: { id: 'user-1', name: 'Learner', email: 'a@example.org', role: 'learner' } });
  });

  it('rejects a duplicate email', async () => {
    users.exists.mockResolvedValue({ _id: 'existing' });
    await expect(service.register({ name: 'Learner', email: 'a@example.org', password: 'password123', role: 'learner' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('authenticates a user using the stored password hash', async () => {
    const user = { id: 'user-1', name: 'Tutor', email: 't@example.org', role: 'tutor', passwordHash: 'hashed' };
    users.findOne.mockReturnValue({ select: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(user) }) });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await service.login({ email: user.email, password: 'password123' });
    expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed');
    expect(result.accessToken).toBe('signed-token');
  });

  it('rejects invalid credentials with the same response', async () => {
    users.findOne.mockReturnValue({ select: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(null) }) });
    await expect(service.login({ email: 'no@example.org', password: 'password123' })).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
