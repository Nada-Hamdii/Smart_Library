import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Author } from './entities/author.entity';
import { CreateAuthorDto } from './dto/create-author.dto';
import { UpdateAuthorDto } from './dto/update-author.dto';

@Injectable()
export class AuthorsService {
  constructor(
    @InjectRepository(Author) private readonly repository: Repository<Author>,
  ) {}

  private async save(entity: Author) {
    try {
      return await this.repository.save(entity);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
      )
        throw new ConflictException('Email deja utilise');
      throw error;
    }
  }

  create(dto: CreateAuthorDto) {
    return this.save(this.repository.create(dto));
  }
  findAll() {
    return this.repository.find();
  }
  async findOne(id: number) {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Auteur introuvable');
    return entity;
  }
  async update(id: number, dto: UpdateAuthorDto) {
    return this.save(this.repository.merge(await this.findOne(id), dto));
  }
  async remove(id: number) {
    return this.repository.remove(await this.findOne(id));
  }
}
