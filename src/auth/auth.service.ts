import {
  Injectable,
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, createHash } from 'node:crypto';
import { MoreThan, IsNull, QueryFailedError, Repository } from 'typeorm';
import { MailService } from '../mail/mail.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../users/entities/user.entity';
import { CredentialsDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  async register(dto: CredentialsDto) {
    if (await this.repo.findOneBy({ email: dto.email }))
      throw new ConflictException('Email deja utilise');
    const user = this.repo.create({
      email: dto.email,
      password: await bcrypt.hash(dto.password, 12),
      role: UserRole.STUDENT,
    });
    try {
      await this.repo.save(user);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('Email deja utilise');
      }
      throw error;
    }
    await this.mail.welcome(user.email);
    return { id: user.id, email: user.email, role: user.role };
  }

  async forgot(email: string) {
    const user = await this.repo.findOneBy({ email });
    if (user) {
      const token = randomBytes(32).toString('hex');
      await this.repo.update(user.id, {
        resetTokenHash: createHash('sha256').update(token).digest('hex'),
        resetTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });
      await this.mail.reset(user.email, token);
    }
    return { message: 'Si le compte existe, un email sera envoye' };
  }

  async reset(token: string, password: string) {
    const hash = createHash('sha256').update(token).digest('hex');
    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await this.repo.update(
      {
        resetTokenHash: hash,
        resetTokenExpiresAt: MoreThan(new Date()),
        deletedAt: IsNull(),
      },
      {
        password: hashedPassword,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    );
    if (!result.affected) throw new BadRequestException('Token invalide');
    return { message: 'Mot de passe modifie' };
  }

  async login(dto: CredentialsDto) {
    const user = await this.repo
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.email = :email', { email: dto.email })
      .getOne();
    if (!user || !(await bcrypt.compare(dto.password, user.password)))
      throw new UnauthorizedException('Identifiants invalides');
    return {
      access_token: await this.jwt.signAsync({ sub: user.id, role: user.role }),
    };
  }
}
