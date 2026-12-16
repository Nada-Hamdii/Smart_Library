import { randomBytes } from 'node:crypto';
import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { AuthModule } from '../src/auth/auth.module';
import { User } from '../src/users/entities/user.entity';

@Controller()
class JwtTestController {
  @Get()
  @UseGuards(AuthGuard('jwt'))
  currentUser(@Req() req: { user: unknown }) {
    return req.user;
  }
}

it('accepts a valid bearer token for one hour and rejects missing, expired or incorrectly signed tokens', async () => {
  const secret = randomBytes(32).toString('hex');
  const fixture = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
      AuthModule,
    ],
    controllers: [JwtTestController],
  })
    .overrideProvider(ConfigService)
    .useValue(
      new ConfigService({
        JWT_SECRET: secret,
        MAIL_HOST: 'localhost',
        MAIL_PORT: 1025,
        MAIL_FROM: 'test@example.test',
      }),
    )
    .overrideProvider(getRepositoryToken(User))
    .useValue({})
    .compile();
  const app = fixture.createNestApplication();
  try {
    await app.init();
    const client = request(app.getHttpServer());
    const jwt = app.get(JwtService);
    const payload = { sub: 'test-user', role: 'STUDENT' };
    const token = jwt.sign(payload);
    const claims = jwt.verify<{ iat: number; exp: number }>(token);
    expect(claims.exp - claims.iat).toBe(3600);
    await client
      .get('/')
      .set('Authorization', 'Bearer ' + token)
      .expect(200, { id: payload.sub, role: payload.role });
    await client.get('/').expect(401);
    for (const invalid of [
      jwt.sign(payload, { expiresIn: -1 }),
      jwt.sign(payload, { secret: randomBytes(32).toString('hex') }),
    ]) {
      await client
        .get('/')
        .set('Authorization', 'Bearer ' + invalid)
        .expect(401);
    }
  } finally {
    await app.close();
  }
});
