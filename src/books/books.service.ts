import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  Brackets,
  QueryFailedError,
  Not,
  IsNull,
  LessThan,
  LessThanOrEqual,
  MoreThan,
  MoreThanOrEqual,
  Between,
  Like,
  In,
  Equal,
} from 'typeorm';
import { Book } from './entities/book.entity';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { SearchBookDto } from './dto/search-book.dto';
import { Author } from '../authors/entities/author.entity';
import { Category } from '../categories/entities/category.entity';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(Book)
    private readonly repository: Repository<Book>,
    @InjectRepository(Author)
    private readonly authorRepository: Repository<Author>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}
  async uploadCover(id: number, file: Express.Multer.File) {
    const book = await this.findOne(id);
    const name =
      randomUUID() + (file.mimetype === 'image/png' ? '.png' : '.jpg');
    await mkdir('uploads', { recursive: true });
    const path = join('uploads', name);
    await writeFile(path, file.buffer, { flag: 'wx' });
    book.cover = name;
    try {
      return await this.repository.save(book);
    } catch (error) {
      await unlink(path).catch(() => undefined);
      throw error;
    }
  }

  async assignAuthor(id: number, authorId: number) {
    const book = await this.findOne(id);
    const author = await this.authorRepository.findOneBy({ id: authorId });
    if (!author) throw new NotFoundException('Auteur introuvable');
    book.author = author;
    return this.repository.save(book);
  }

  async assignCategories(id: number, ids: string[]) {
    const book = await this.findOne(id);
    const uniqueIds = [...new Set(ids.map((value) => value.toLowerCase()))];
    const categories = await this.categoryRepository.findBy({
      id: In(uniqueIds),
    });
    if (categories.length !== uniqueIds.length)
      throw new NotFoundException('Categorie introuvable');
    book.categories = categories;
    return this.repository.save(book);
  }

  async details(id: number) {
    const book = await this.repository.findOne({
      where: { id },
      relations: { author: true, categories: true },
    });
    if (!book) throw new NotFoundException('Livre introuvable');
    return book;
  }

  findWithRelations() {
    return this.repository
      .createQueryBuilder('book')
      .leftJoinAndSelect('book.author', 'author')
      .leftJoinAndSelect('book.categories', 'category')
      .getMany();
  }

  async create(dto: CreateBookDto) {
    try {
      return await this.repository.save(this.repository.create(dto));
    } catch (e) {
      if (
        e instanceof QueryFailedError &&
        (e.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
      )
        throw new ConflictException('ISBN deja utilise');
      throw e;
    }
  }
  statistics() {
    return this.repository
      .createQueryBuilder('book')
      .select('book.year', 'year')
      .addSelect('COUNT(book.id)', 'total')
      .addSelect('AVG(book.price)', 'averagePrice')
      .groupBy('book.year')
      .having('COUNT(book.id) >= :min', { min: 2 })
      .getRawMany();
  }

  offers() {
    return this.repository
      .createQueryBuilder('book')
      .where('book.stock > :stock')
      .setParameter('stock', 0)
      .andWhere(
        new Brackets((qb) => {
          qb.where('book.price < :price', { price: 60 }).orWhere(
            'book.year IN (:...years)',
            { years: [2020, 2024] },
          );
        }),
      )
      .getMany();
  }

  findAllCached() {
    return this.repository.find({ cache: 10000 });
  }

  findAll() {
    return this.repository.find();
  }
  priceBelow60() {
    return this.repository.findBy({ price: LessThan(60) });
  }

  priceAtMost65() {
    return this.repository.findBy({ price: LessThanOrEqual(65) });
  }

  priceAbove80() {
    return this.repository.findBy({ price: MoreThan(80) });
  }

  stockAtLeast5() {
    return this.repository.findBy({ stock: MoreThanOrEqual(5) });
  }

  priceBetween50And100() {
    return this.repository.findBy({ price: Between(50, 100) });
  }

  titleLikeNest() {
    return this.repository.findBy({ title: Like('%Nest%') });
  }

  year2020Or2024() {
    return this.repository.findBy({ year: In([2020, 2024]) });
  }

  yearExcept2020() {
    return this.repository.findBy({ year: Not(2020) });
  }

  outOfStock() {
    return this.repository.findBy({ stock: Equal(0) });
  }

  withoutDescription() {
    return this.repository.findBy({ description: IsNull() });
  }

  countInStock() {
    return this.repository.count({ where: { stock: MoreThan(0) } });
  }

  yearHighlights() {
    return this.repository.find({
      select: { id: true, title: true, price: true },
      where: [{ year: 2020 }, { year: 2024 }],
      order: { price: 'ASC' },
      skip: 0,
      take: 5,
    });
  }

  firstPageById() {
    return this.repository.findAndCount({
      skip: 0,
      take: 5,
      order: { id: 'ASC' },
    });
  }
  async search(dto: SearchBookDto) {
    const qb = this.repository.createQueryBuilder('book');
    if (dto.search)
      qb.where('book.title LIKE :title', { title: `%${dto.search}%` });
    const [data, total] = await qb
      .orderBy('book.price', 'ASC')
      .addOrderBy('book.id', 'ASC')
      .skip((dto.page - 1) * dto.limit)
      .take(dto.limit)
      .getManyAndCount();
    return {
      data,
      total,
      page: dto.page,
      limit: dto.limit,
      totalPages: Math.ceil(total / dto.limit),
    };
  }

  async findOne(id: number) {
    const book = await this.repository.findOneBy({ id });
    if (!book) throw new NotFoundException('Livre introuvable');
    return book;
  }
  async update(id: number, dto: UpdateBookDto) {
    await this.findOne(id);
    const book = await this.repository.preload({ ...dto, id });
    if (!book) throw new NotFoundException();
    return this.repository.save(book);
  }
  async softDelete(id: number) {
    await this.findOne(id);
    return this.repository.softDelete(id);
  }

  trash() {
    return this.repository.find({
      withDeleted: true,
      where: { deletedAt: Not(IsNull()) },
    });
  }

  async restore(id: number) {
    const book = await this.repository.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!book) throw new NotFoundException();
    return this.repository.recover(book);
  }

  async remove(id: number) {
    return this.repository.remove(await this.findOne(id));
  }
}
