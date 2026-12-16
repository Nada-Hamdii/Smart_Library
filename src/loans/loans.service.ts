import {
  Injectable,
  Logger,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager, IsNull } from 'typeorm';
import { Book, BookStatus } from '../common/entities/book.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { MailService } from '../mail/mail.service';
import { Loan } from './entities/loan.entity';

@Injectable()
export class LoansService {
  private readonly logger = new Logger(LoansService.name);
  private readonly days: number;
  constructor(
    private readonly dataSource: DataSource,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.days = Number(config.get('LOAN_DAYS', 14));
    if (!Number.isSafeInteger(this.days) || this.days < 1)
      throw new Error('LOAN_DAYS doit etre un entier positif');
  }

  private async lockStudent(m: EntityManager, id: string) {
    const user = await m.findOne(User, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    if (user.role !== UserRole.STUDENT) throw new ForbiddenException();
    return user;
  }

  async borrow(userId: string, bookId: number) {
    const { loan, email, title } = await this.dataSource.transaction(
      async (m) => {
        const user = await this.lockStudent(m, userId);
        const active = await m.count(Loan, {
          where: { user: { id: userId }, returnedAt: IsNull() },
        });
        if (active >= 3) throw new ConflictException('Limite atteinte');
        const book = await m.findOne(Book, {
          where: { id: bookId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!book || book.stock <= 0 || book.status !== BookStatus.AVAILABLE)
          throw new ConflictException('Indisponible');
        book.stock--;
        await m.save(book);
        const borrowedAt = new Date();
        const loan = await m.save(
          m.create(Loan, {
            user,
            book,
            borrowedAt,
            dueDate: new Date(borrowedAt.getTime() + this.days * 86400000),
            returnedAt: null,
          }),
        );
        return { loan, email: user.email, title: book.title };
      },
    );
    await this.notify(loan.id, () =>
      this.mail.loanConfirmation(email, title, loan.dueDate),
    );
    return { id: loan.id, bookId, dueDate: loan.dueDate };
  }

  async returnLoan(userId: string, id: number) {
    const { bookId, returnedAt, email, title } =
      await this.dataSource.transaction(async (m) => {
        const user = await this.lockStudent(m, userId);
        const loan = await m.findOne(Loan, {
          where: { id, user: { id: userId } },
          lock: { mode: 'pessimistic_write' },
        });
        if (!loan) throw new NotFoundException('Emprunt introuvable');
        if (loan.returnedAt)
          throw new ConflictException('Emprunt deja retourne');
        const book = await m.findOne(Book, {
          where: { id: loan.bookId },
          withDeleted: true,
          lock: { mode: 'pessimistic_write' },
        });
        if (!book) throw new NotFoundException('Livre introuvable');
        book.stock++;
        await m.save(book);
        loan.returnedAt = new Date();
        await m.save(loan);
        return {
          bookId: book.id,
          returnedAt: loan.returnedAt,
          email: user.email,
          title: book.title,
        };
      });
    await this.notify(id, () => this.mail.returnConfirmation(email, title));
    return { id, bookId, returnedAt };
  }

  // Une erreur SMTP ne doit pas faire rejouer une transaction deja validee.
  private async notify(id: number, send: () => Promise<unknown>) {
    try {
      await send();
    } catch {
      this.logger.warn(`Echec de notification pour l'emprunt ${id}`);
    }
  }
}
