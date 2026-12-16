import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  LoggingInterceptor,
  ResponseInterceptor,
} from '../src/common/interceptors/http.interceptor';

@Controller()
class TestController {
  @Get('wrapped')
  @UseInterceptors(LoggingInterceptor, ResponseInterceptor)
  wrapped() {
    return 'ok';
  }

  @Get('plain')
  plain() {
    return 'ok';
  }
}

it('applies the interceptors only to the decorated route', async () => {
  const fixture = await Test.createTestingModule({
    controllers: [TestController],
  }).compile();
  const app = fixture.createNestApplication();
  try {
    await app.init();
    const client = request(app.getHttpServer());
    await client.get('/wrapped').expect(200, { success: true, data: 'ok' });
    await client.get('/plain').expect(200, 'ok');
  } finally {
    await app.close();
  }
});
