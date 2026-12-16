import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly repository: Repository<Category>,
  ) {}

  private async save(entity: Category) {
    try {
      return await this.repository.save(entity);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
      )
        throw new ConflictException('Nom de categorie deja utilise');
      throw error;
    }
  }

  create(dto: CreateCategoryDto) {
    return this.save(this.repository.create(dto));
  }
  findAll() {
    return this.repository.find();
  }
  async findOne(id: string) {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Categorie introuvable');
    return entity;
  }
  async update(id: string, dto: UpdateCategoryDto) {
    return this.save(this.repository.merge(await this.findOne(id), dto));
  }
  async remove(id: string) {
    return this.repository.remove(await this.findOne(id));
  }
}
