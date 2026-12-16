import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { BooksService } from './books.service';
import { Book } from './entities/book.entity';
import { Author } from '../authors/entities/author.entity';
import { Category } from '../categories/entities/category.entity';

describe('BooksService', () => {
  const repo = { find: jest.fn(), findOneBy: jest.fn() };
  const service = new BooksService(
    repo as unknown as Repository<Book>,
    {} as Repository<Author>,
    {} as Repository<Category>,
  );
  it('returns books', async () => {
    repo.find.mockResolvedValue([{ id: 1 }]);
    expect(await service.findAll()).toEqual([{ id: 1 }]);
  });
  it('rejects missing book', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });
});
