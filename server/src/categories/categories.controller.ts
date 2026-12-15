import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import { createCategorySchema, type CreateCategoryDto } from './dto/create-category.dto.js';
import { updateCategorySchema, type UpdateCategoryDto } from './dto/update-category.dto.js';
import { paginationQuerySchema, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/enums.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Roles(Role.manager)
  @Post()
  createCategory(@Body({ schema: createCategorySchema }) createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  @Public()
  @Get()
  getAllCategory(@Query({ schema: paginationQuerySchema }) query: PaginationQueryDto) {
    return this.categoriesService.findAll(query);
  }

  @Public()
  @Get(':id')
  getCategory(@Param('id') id: string) {
    return this.categoriesService.findOne(id);
  }

  @Roles(Role.manager)
  @Patch(':id')
  updateCategory(@Param('id') id: string, @Body({ schema: updateCategorySchema }) updateCategoryDto: UpdateCategoryDto) {
    return this.categoriesService.update(id, updateCategoryDto);
  }

  @Roles(Role.manager)
  @Delete(':id')
  removeCategory(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
