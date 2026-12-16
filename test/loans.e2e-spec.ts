import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource, In } from 'typeorm';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { Book } from '../src/books/entities/book.entity';
import { User } from '../src/users/entities/user.entity';
import { Loan } from '../src/loans/entities/loan.entity';

it('serializes student loans, enforces ownership and restores stock exactly once', async () => {
  const fixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = fixture.createNestApplication();
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.init();
  const db = app.get(DataSource);
  const client = request(app.getHttpServer());
  const jwt = app.get(JwtService);
  const users: User[] = [];
  const books: Book[] = [];
  try {
    expect(db.options.database).toBe('smart_library_e2e');
    for (let i = 0; i < 2; i++) {
      users.push(
        await db.manager.save(
          db.manager.create(User, {
            email: randomUUID() + '@example.test',
            password: 'unused',
          }),
        ),
      );
    }
    for (let i = 0; i < 5; i++) {
      books.push(
        await db.manager.save(
          db.manager.create(Book, {
            isbn: randomUUID().slice(0, 18),
            title: 'Test ' + i,
            year: 2024,
            stock: i === 4 ? 0 : 1,
            price: 10,
          }),
        ),
      );
    }
    const auth = (student = 0) =>
      'Bearer ' +
      jwt.sign({ sub: users[student].id, role: users[student].role });
    const borrow = (index: number) =>
      client
        .post('/v1/loans')
        .set('Authorization', auth())
        .send({ bookId: books[index].id });
    const giveBack = (id: number, student = 0) =>
      client
        .patch('/v1/loans/' + id + '/return')
        .set('Authorization', auth(student));
    const stock = async (index: number) =>
      (await db.manager.findOneByOrFail(Book, { id: books[index].id })).stock;
    await borrow(4)
      .expect(409)
      .expect(/Indisponible/);
    const first = await borrow(0).expect(201);
    const id = first.body.id as number;
    expect(await stock(0)).toBe(0);
    await borrow(1).expect(201);
    const results = await Promise.all([borrow(2), borrow(3)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)?.body.message).toBe(
      'Limite atteinte',
    );
    const fourth = results[0].status === 409 ? 2 : 3;
    expect(await stock(fourth)).toBe(1);
    await borrow(fourth).expect(409);
    await giveBack(id, 1).expect(404);
    expect(await stock(0)).toBe(0);
    const returns = await Promise.all([giveBack(id), giveBack(id)]);
    expect(returns.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await stock(0)).toBe(1);
    expect(
      (await db.manager.findOneByOrFail(Loan, { id })).returnedAt,
    ).toBeInstanceOf(Date);
    await giveBack(id).expect(409);
    await borrow(fourth).expect(201);
    const response = await fetch('http://mailpit:8025/api/v1/messages');
    const inbox = (await response.json()) as {
      messages: { To: { Address: string }[]; Subject: string }[];
    };
    const subjects = inbox.messages
      .filter((msg) => msg.To.some((t) => t.Address === users[0].email))
      .map((msg) => msg.Subject);
    expect(subjects.filter((s) => s === 'Emprunt confirme')).toHaveLength(4);
    expect(subjects.filter((s) => s === 'Retour confirme')).toHaveLength(1);
  } finally {
    try {
      for (const user of users)
        await db.manager.delete(Loan, { user: { id: user.id } });
      if (books.length)
        await db.manager.delete(Book, { id: In(books.map((b) => b.id)) });
      if (users.length)
        await db.manager.delete(User, { id: In(users.map((u) => u.id)) });
    } finally {
      await app.close();
    }
  }
});
