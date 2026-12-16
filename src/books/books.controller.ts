import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Version,
  ParseIntPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
  NotFoundException,
  Res,
  ParseFilePipe,
  FileTypeValidator,
  MaxFileSizeValidator,
} from '@nestjs/common';
import type { Response } from 'express';
import { resolve } from 'node:path';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiBearerAuth,
  ApiBody,
  ApiProduces,
  ApiConsumes,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { BooksService } from './books.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { SearchBookDto } from './dto/search-book.dto';
import {
  AssignAuthorDto,
  AssignCategoriesDto,
} from './dto/assign-relations.dto';

import { AuthGuard } from '@nestjs/passport';
import { Roles, RolesGuard } from '../common/roles';
import { UserRole } from '../users/entities/user.entity';

const MAX_COVER_SIZE = 2 * 1024 * 1024;

@ApiTags('Books')
@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Creer un livre' })
  @ApiResponse({ status: 201 })
  @ApiResponse({ status: 409 })
  create(@Body() dto: CreateBookDto) {
    return this.booksService.create(dto);
  }
  @Get() findAll() {
    return this.booksService.findAll();
  }
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('trash')
  trash() {
    return this.booksService.trash();
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Delete(':id/soft')
  softDelete(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.softDelete(id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/restore')
  restore(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.restore(id);
  }

  @Get('price-below-60')
  priceBelow60() {
    return this.booksService.priceBelow60();
  }

  @Get('price-at-most-65')
  priceAtMost65() {
    return this.booksService.priceAtMost65();
  }

  @Get('price-above-80')
  priceAbove80() {
    return this.booksService.priceAbove80();
  }

  @Get('stock-at-least-5')
  stockAtLeast5() {
    return this.booksService.stockAtLeast5();
  }

  @Get('price-between-50-and-100')
  priceBetween50And100() {
    return this.booksService.priceBetween50And100();
  }

  @Get('title-like-nest')
  titleLikeNest() {
    return this.booksService.titleLikeNest();
  }

  @Get('year-2020-or-2024')
  year2020Or2024() {
    return this.booksService.year2020Or2024();
  }

  @Get('year-except-2020')
  yearExcept2020() {
    return this.booksService.yearExcept2020();
  }

  @Get('out-of-stock')
  outOfStock() {
    return this.booksService.outOfStock();
  }

  @Get('without-description')
  withoutDescription() {
    return this.booksService.withoutDescription();
  }

  @Get('count-in-stock')
  countInStock() {
    return this.booksService.countInStock();
  }

  @Get('year-highlights')
  yearHighlights() {
    return this.booksService.yearHighlights();
  }

  @Get('first-page-by-id')
  firstPageById() {
    return this.booksService.firstPageById();
  }
  @Get('search')
  search(@Query() dto: SearchBookDto) {
    return this.booksService.search(dto);
  }

  @Get()
  @Version('2')
  findAllV2(@Query() dto: SearchBookDto) {
    return this.booksService.search(dto);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('statistics')
  statistics() {
    return this.booksService.statistics();
  }

  @Get('offers')
  offers() {
    return this.booksService.offers();
  }

  @Get('cached')
  findAllCached() {
    return this.booksService.findAllCached();
  }

  @Get('with-relations')
  findWithRelations() {
    return this.booksService.findWithRelations();
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('uploads')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files'],
      properties: {
        files: {
          type: 'array',
          minItems: 1,
          maxItems: 5,
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      storage: memoryStorage(),
      limits: { fileSize: MAX_COVER_SIZE },
    }),
  )
  async uploadMultiple(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('Fichiers requis');
    const validator = new FileTypeValidator({
      fileType: /^image\/(png|jpeg)$/,
    });
    for (const file of files) {
      if (!(await validator.isValid(file)))
        throw new BadRequestException('Image PNG ou JPEG requise');
    }
    return { count: files.length };
  }

  @Get(':id/cover')
  @ApiProduces('image/png', 'image/jpeg')
  @ApiResponse({ status: 200, schema: { type: 'string', format: 'binary' } })
  @ApiResponse({ status: 404, description: 'Livre ou couverture introuvable' })
  async downloadCover(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    const { cover } = await this.booksService.findOne(id);
    if (!cover || !/^[a-zA-Z0-9_-]+\.(png|jpe?g)$/i.test(cover))
      throw new NotFoundException('Couverture introuvable');
    return new Promise<void>((resolveFile, reject) => {
      res.sendFile(
        cover,
        {
          root: resolve('uploads'),
          headers: {
            'Content-Disposition': 'attachment; filename="' + cover + '"',
          },
        },
        (error) => {
          if (!error) return resolveFile();
          reject(
            (error as NodeJS.ErrnoException).code === 'ENOENT'
              ? new NotFoundException('Couverture introuvable')
              : error,
          );
        },
      );
    });
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post(':id/cover')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_COVER_SIZE },
    }),
  )
  uploadCover(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new FileTypeValidator({ fileType: /^image\/(png|jpeg)$/ }),
          new MaxFileSizeValidator({ maxSize: MAX_COVER_SIZE }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.booksService.uploadCover(id, file);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/author')
  assignAuthor(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignAuthorDto,
  ) {
    return this.booksService.assignAuthor(id, dto.authorId);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/categories')
  assignCategories(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignCategoriesDto,
  ) {
    return this.booksService.assignCategories(id, dto.ids);
  }

  @Get(':id/details')
  details(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.details(id);
  }

  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.findOne(id);
  }
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBookDto) {
    return this.booksService.update(id, dto);
  }
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.remove(id);
  }
}
