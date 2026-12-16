import { DataSource } from 'typeorm';
import { join } from 'node:path';
import { Author } from './authors/entities/author.entity';
import { Category } from './categories/entities/category.entity';
import { Book } from './books/entities/book.entity';
import { BookTranslation } from './books/entities/book-translation.entity';
import { Loan } from './loans/entities/loan.entity';
import { User } from './users/entities/user.entity';
import { Profile } from './users/entities/profile.entity';

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error('Variable manquante : ' + name);
  return value;
}

export default new DataSource({
  type: 'mysql',
  host: required('DB_HOST'),
  port: Number(required('DB_PORT')),
  username: required('DB_USERNAME'),
  password: required('DB_PASSWORD'),
  database: required('DB_NAME'),
  synchronize: false,
  cache: true,
  entities: [Author, Category, Book, BookTranslation, Loan, User, Profile],
  migrations: [join(__dirname, 'migrations', '*.js')],
});
