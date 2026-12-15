import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { CommentsService } from './comments.service.js';
import { createCommentSchema, type CreateCommentDto } from './dto/create-comment.dto.js';
import { updateCommentSchema, type UpdateCommentDto } from './dto/update-comment.dto.js';
import { paginationQuerySchema, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/interfaces/authuser.interface.js';
import { Role } from '../generated/prisma/enums.js';

@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Roles(Role.user, Role.manager)
  @Post()
  createComment(
    @Body({ schema: createCommentSchema }) createCommentDto: CreateCommentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.commentsService.create(createCommentDto, user);
  }

  @Public()
  @Get()
  getAllComments(@Query({ schema: paginationQuerySchema }) query: PaginationQueryDto) {
    return this.commentsService.findAll(query);
  }

  @Public()
  @Get(':id')
  getComment(@Param('id') id: string) {
    return this.commentsService.findOne(id);
  }

  @Roles(Role.user, Role.manager)
  @Patch(':id')
  updateComment(
    @Param('id') id: string,
    @Body({ schema: updateCommentSchema }) updateCommentDto: UpdateCommentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.commentsService.update(id, updateCommentDto, user);
  }

  @Roles(Role.user, Role.manager)
  @Delete(':id')
  removeComment(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.commentsService.remove(id, user);
  }
}
