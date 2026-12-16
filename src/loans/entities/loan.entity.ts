import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  RelationId,
} from 'typeorm';
import { Book } from '../../books/entities/book.entity';
import { User } from '../../users/entities/user.entity';

@Entity('loans')
export class Loan {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => Book, { nullable: false, onDelete: 'RESTRICT' }) book: Book;
  @RelationId((loan: Loan) => loan.book) bookId: number;
  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' }) user: User;
  @Column({ type: 'datetime' }) borrowedAt: Date;
  @Column({ type: 'datetime' }) dueDate: Date;
  @Column({ type: 'datetime', nullable: true }) returnedAt: Date | null;
}
