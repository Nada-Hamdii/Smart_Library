import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from './entities/book.entity';
import { BooksService } from './books.service';
import { BooksController } from './books.controller';
import { BookTranslation } from './entities/book-translation.entity';
import { Author } from '../authors/entities/author.entity';
import { Category } from '../categories/entities/category.entity';
import { RolesGuard } from '../common/roles';
@Module({
  imports: [
    TypeOrmModule.forFeature([Book, BookTranslation, Author, Category]),
  ],
  providers: [BooksService, RolesGuard],
  controllers: [BooksController],
  exports: [BooksService],
})
export class BooksModule {}
