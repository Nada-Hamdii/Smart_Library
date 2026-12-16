import { Test, TestingModule } from '@nestjs/testing';
import { AuthorsService } from './authors.service';

import { getRepositoryToken } from '@nestjs/typeorm';
import { Author } from './entities/author.entity';

describe('AuthorsService', () => {
  let service: AuthorsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthorsService,
        ...[Author].map((entity) => ({
          provide: getRepositoryToken(entity),
          useValue: {},
        })),
      ],
    }).compile();

    service = module.get<AuthorsService>(AuthorsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
