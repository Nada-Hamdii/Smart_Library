const { DataSource } = require('typeorm');
const { Book } = require('../dist/books/entities/book.entity.js');
const { BooksService } = require('../dist/books/books.service.js');
const assert = require('node:assert/strict');
const { Author } = require('../dist/authors/entities/author.entity.js');
const { Category } = require('../dist/categories/entities/category.entity.js');
const env = process.env;
async function run() {
  const db = await new DataSource({
    type: 'mysql',
    host: env.DB_HOST,
    port: Number(env.DB_PORT),
    username: env.DB_USERNAME,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    entities: [Book, Author, Category],
  }).initialize();
  const runner = db.createQueryRunner();
  try {
    await runner.startTransaction();
    const repo = runner.manager.getRepository(Book);
    const service = new BooksService(
      repo,
      runner.manager.getRepository(Author),
      runner.manager.getRepository(Category),
    );
    const before = await repo.count();
    const prefix = 'T' + Date.now();
    const books = await repo.save(
      [2020, 2024].map((year, i) =>
        repo.create({
          title: 'Nest ' + prefix + i,
          isbn: prefix + i,
          year,
          price: 55 + i,
          stock: i,
        }),
      ),
    );
    assert.equal(await repo.count(), before + 2);
    assert.equal(
      (await service.search({ search: prefix, page: 1, limit: 1 })).totalPages,
      2,
    );
    for (const method of [
      'priceBelow60',
      'year2020Or2024',
      'titleLikeNest',
      'outOfStock',
    ]) {
      assert.ok((await service[method]()).some((b) => b.id === books[0].id));
    }
    const author = await runner.manager.save(Author, {
      name: prefix,
      email: prefix + '@example.com',
    });
    const categories = await runner.manager.save(Category, [
      { name: prefix + 'A' },
      { name: prefix + 'B' },
    ]);
    const bookId = books[0].id;
    await repo
      .createQueryBuilder()
      .relation('author')
      .of(bookId)
      .set(author.id);
    await repo
      .createQueryBuilder()
      .relation('categories')
      .of(bookId)
      .add(categories);
    const linked = await repo.findOneOrFail({
      where: { id: bookId },
      relations: { author: true, categories: true },
    });
    assert.equal(linked.author.id, author.id);
    assert.deepEqual(
      linked.categories.map((c) => c.id).sort(),
      categories.map((c) => c.id).sort(),
    );
    for (const entity of [author, ...categories]) {
      const inverse = await runner.manager.findOneOrFail(
        entity === author ? Author : Category,
        { where: { id: entity.id }, relations: { books: true } },
      );
      assert.equal(inverse.books[0].id, bookId);
    }
    await runner.manager.delete(Author, author.id);
    const retained = await repo.findOneOrFail({
      where: { id: bookId },
      relations: { author: true, categories: true },
    });
    assert.equal(retained.author, null);
    assert.equal(retained.categories.length, 2);
    console.log('Relations and SET NULL verified');
    const query = repo
      .createQueryBuilder('book')
      .where('book.isbn = :isbn')
      .setParameter('isbn', books[1].isbn);
    console.log(query.getSql());
    assert.equal((await query.getOne()).id, books[1].id);
    assert.equal(
      (await query.clone().select('book.id', 'id').getRawOne()).id,
      books[1].id,
    );
    assert.equal(await query.getCount(), 1);

    await repo.update(books[0].id, { year: 2024, price: 80 });
    await repo.update(books[1].id, { price: 85 });
    const stats = (await service.statistics()).find(
      (row) => Number(row.year) === 2024,
    );
    const expected = await repo.findBy({ year: 2024 });
    assert.equal(Number(stats.total), expected.length);
    assert.ok(
      Math.abs(
        Number(stats.averagePrice) -
          expected.reduce((sum, b) => sum + b.price, 0) / expected.length,
      ) < 0.001,
    );
    console.log(stats);
    const offers = await service.offers();
    assert.ok(offers.some((b) => b.id === books[1].id));
    assert.ok(!offers.some((b) => b.id === books[0].id));
    await repo.update(books[1].id, { year: 2019, price: 59 });
    assert.ok((await service.offers()).some((b) => b.id === books[1].id));
    await repo.update(books[1].id, { price: 60 });
    assert.ok(!(await service.offers()).some((b) => b.id === books[1].id));

    const id = books[0].id;
    const update = await repo.update(id, { price: 90 });
    assert.equal(update.affected, 1);
    assert.equal((await repo.findOneByOrFail({ id })).price, 90);
    const removal = await repo.delete(id);
    assert.equal(removal.affected, 1);
    assert.equal(await repo.count(), before + 1);
    console.log({
      before,
      saved: books.length,
      updated: update.affected,
      deleted: removal.affected,
    });
    await runner.rollbackTransaction();
    assert.equal(await repo.count(), before);
    console.log('After rollback', await repo.count());
    console.log(
      await runner
        .query("SHOW KEYS FROM book_translations WHERE Key_name='PRIMARY'")
        .then((rows) => rows.map((r) => r.Column_name)),
    );
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await db.destroy();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
