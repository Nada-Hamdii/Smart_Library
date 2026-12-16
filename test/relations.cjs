const assert = require('node:assert/strict');
const request = require('supertest');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe, VersioningType } = require('@nestjs/common');
const { DataSource, EntitySchema } = require('typeorm');
const { AppModule } = require('../dist/app.module.js');
const { Book } = require('../dist/books/entities/book.entity.js');

async function run() {
  const env = process.env;
  assert.equal(env.DB_NAME, 'relation_test');
  assert.match(env.DB_HOST, /^library-test-\d+$/);
  const app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    const client = request(app.getHttpServer());
    const adminToken = app
      .get(require('@nestjs/jwt').JwtService)
      .sign({ sub: require('node:crypto').randomUUID(), role: 'ADMIN' });
    async function http(
      method,
      path,
      body,
      status = method === 'post' ? 201 : 200,
    ) {
      const response = await client[method]('/v1/' + path)
        .set('Authorization', 'Bearer ' + adminToken)
        .send(body);
      assert.equal(
        response.status,
        status,
        method + ' ' + path + ': ' + response.text,
      );
      return response.body;
    }
    const a = { name: 'Ada', email: 'ada@example.com' };
    const author = await http('post', 'authors', a);
    await http('post', 'authors', a, 409);
    await http('post', 'authors', { ...a, email: 'invalid' }, 400);
    await http('get', 'authors/abc', undefined, 400);
    await http('get', 'categories/abc', undefined, 400);
    const cat = await http('post', 'categories', { name: 'Science' });
    const other = await http('post', 'categories', { name: 'History' });
    await http('post', 'categories', { name: 'History' }, 409);
    for (const [route, item] of [
      ['authors', author],
      ['categories', cat],
    ]) {
      const path = route + '/' + item.id;
      assert.ok((await http('get', route)).some((x) => x.id === item.id));
      await http('patch', path, { name: 'Updated' });
      assert.equal((await http('get', path)).name, 'Updated');
    }
    const data = {
      title: 'Test',
      isbn: 'test1',
      price: 1,
      stock: 1,
      year: 2024,
    };
    const book = await http('post', 'books', data);
    await http('post', 'books', { ...data, isbn: 'test2' });
    const path = 'books/' + book.id;
    await http('patch', path + '/author', { authorId: 0 }, 400);
    await http('patch', path + '/author', { authorId: 999 }, 404);
    await http('patch', path + '/author', { authorId: author.id });
    await http('patch', path + '/categories', { ids: ['bad'] }, 400);
    await http('patch', path + '/categories', {
      ids: [cat.id, other.id, cat.id],
    });
    await http(
      'patch',
      path + '/categories',
      { ids: [cat.id, require('node:crypto').randomUUID()] },
      404,
    );
    const details = await http('get', path + '/details');
    assert.equal(details.author.id, author.id);
    assert.equal(details.categories.length, 2);
    const joined = await http('get', 'books/with-relations');
    assert.equal(joined.length, 2);
    assert.equal(joined.find((x) => x.id === book.id).categories.length, 2);
    const repo = app.get(DataSource).getRepository(Book);
    const qb = () => repo.createQueryBuilder('b');
    assert.equal(
      (await qb().innerJoinAndSelect('b.author', 'a').getMany()).length,
      1,
    );
    const left = await qb().leftJoin('b.author', 'a').getMany();
    assert.equal(left.length, 2);
    assert.ok(left.every((x) => x.author === undefined));
    await http('delete', 'authors/' + author.id);
    assert.equal((await http('get', path + '/details')).author, null);
    await http('patch', path + '/categories', { ids: [] });
    assert.deepEqual((await http('get', path + '/details')).categories, []);
    await http('delete', 'categories/' + cat.id);
    await http('get', 'categories/' + cat.id, undefined, 404);
    console.log('CRUD, validation, assignments, joins and SET NULL OK');
  } finally {
    await app.close();
  }
  await variants(env);
}

async function variants(env) {
  const columns = {
    id: { type: Number, primary: true, generated: true },
    name: { type: String },
  };
  const parent = new EntitySchema({ name: 'TestAuthor', columns });
  const child = new EntitySchema({
    name: 'TestBook',
    columns,
    relations: {
      author: {
        type: 'many-to-one',
        target: 'TestAuthor',
        eager: true,
        cascade: ['insert'],
        onDelete: 'RESTRICT',
      },
      editor: { type: 'many-to-one', target: 'TestAuthor', lazy: true },
    },
  });
  const db = await new DataSource({
    type: 'mysql',
    host: env.DB_HOST,
    username: env.DB_USERNAME,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    entities: [parent, child],
    synchronize: true,
  }).initialize();
  try {
    const books = db.getRepository(child);
    const authors = db.getRepository(parent);
    const b = await books.save({ name: 'Sample', author: { name: 'Writer' } });
    assert.equal(await authors.count(), 1);
    await books
      .createQueryBuilder()
      .relation('editor')
      .of(b.id)
      .set(b.author.id);
    const found = await books.findOneByOrFail({ id: b.id });
    assert.equal(found.author.name, 'Writer');
    assert.ok(found.editor instanceof Promise);
    assert.equal((await found.editor).name, 'Writer');
    assert.equal(
      (await books.createQueryBuilder('b').getOne()).author,
      undefined,
    );
    await books.createQueryBuilder().relation('editor').of(b.id).set(null);
    await assert.rejects(
      authors.delete(b.author.id),
      (e) => e.driverError?.errno === 1451,
    );
    console.log('Eager, lazy Promise, cascade insert and RESTRICT OK');
  } finally {
    await db.destroy();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
