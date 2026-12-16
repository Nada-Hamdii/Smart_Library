import { Author } from '../../authors/entities/author.entity';
import { Category } from '../../categories/entities/category.entity';
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  ManyToMany,
  JoinTable,
  BeforeInsert,
  AfterLoad,
  BeforeUpdate,
  AfterUpdate,
  BeforeRemove,
  AfterRemove,
} from 'typeorm';
import { TimestampEntity } from '../../common/entities/timestamp.entity';
export enum BookStatus {
  AVAILABLE = 'AVAILABLE',
  UNAVAILABLE = 'UNAVAILABLE',
}
@Entity('books')
export class Book extends TimestampEntity {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 150 }) title: string;
  @Column({ length: 20, unique: true, update: false }) isbn: string;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'float' }) price: number;
  @Column({ type: 'int', default: 0 }) stock: number;
  @Column({ type: 'int' }) year: number;
  @Column({ type: 'enum', enum: BookStatus, default: BookStatus.AVAILABLE })
  status: BookStatus;
  @Column({ type: 'varchar', nullable: true }) cover: string | null;
  @ManyToOne(() => Author, (a) => a.books, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'authorId' })
  author: Author | null;

  @ManyToMany(() => Category, (c) => c.books)
  @JoinTable({ name: 'books_categories' })
  categories: Category[];

  @BeforeInsert()
  normalizeTitle() {
    this.title = this.title.trim();
  }

  @AfterLoad()
  afterLoad() {
    console.log('Loaded', this.id);
  }

  @BeforeUpdate()
  beforeUpdate() {
    console.log('Before update', this.id);
  }

  @AfterUpdate()
  afterUpdate() {
    console.log('After update', this.id);
  }

  @BeforeRemove()
  beforeRemove() {
    console.log('Before remove', this.id);
  }

  @AfterRemove()
  afterRemove() {
    console.log('After remove');
  }
}
