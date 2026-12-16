import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { diskStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import request from 'supertest';

it('filters uploads and writes a generated filename to a temporary destination', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'library-upload-'));
  @Controller()
  class DiskDemo {
    @Post('demo')
    @UseInterceptors(
      FileInterceptor('file', {
        storage: diskStorage({
          destination: (_req, _file, done) => done(null, directory),
          filename: (_req, _file, done) => done(null, randomUUID() + '.png'),
        }),
        limits: { fileSize: 2 * 1024 * 1024 },
        fileFilter: (_req, file, done) => {
          if (file.mimetype !== 'image/png')
            return done(new BadRequestException('PNG requis'), false);
          done(null, true);
        },
      }),
    )
    upload(@UploadedFile() file: Express.Multer.File) {
      if (!file) throw new BadRequestException();
      return { name: file.filename };
    }
  }
  const fixture = await Test.createTestingModule({
    controllers: [DiskDemo],
  }).compile();
  const app = fixture.createNestApplication();
  try {
    await app.init();
    const client = request(app.getHttpServer());
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    );
    const response = await client
      .post('/demo')
      .attach('file', png, 'test.png')
      .expect(201);
    const { name } = response.body as { name: string };
    expect(name).toMatch(/^[a-f0-9-]{36}\.png$/);
    expect(await readFile(join(directory, name))).toEqual(png);
    await client
      .post('/demo')
      .attach('file', Buffer.from('text'), 'test.txt')
      .expect(400);
  } finally {
    await app.close();
    await rm(directory, { recursive: true, force: true });
  }
});
