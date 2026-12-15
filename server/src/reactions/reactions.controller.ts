import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ReactionsService } from './reactions.service.js';
import { createReactionSchema, type CreateReactionDto } from './dto/create-reaction.dto.js';
import { updateReactionSchema, type UpdateReactionDto } from './dto/update-reaction.dto.js';
import { paginationQuerySchema, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/interfaces/authuser.interface.js';
import { Role } from '../generated/prisma/enums.js';

@Controller('reactions')
export class ReactionsController {
  constructor(private readonly reactionsService: ReactionsService) {}

  @Roles(Role.user, Role.manager)
  @Post()
  createReaction(
    @Body({ schema: createReactionSchema }) createReactionDto: CreateReactionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reactionsService.create(createReactionDto, user);
  }

  @Public()
  @Get()
  getAllReactions(@Query({ schema: paginationQuerySchema }) query: PaginationQueryDto) {
    return this.reactionsService.findAll(query);
  }

  @Public()
  @Get(':id')
  getReaction(@Param('id') id: string) {
    return this.reactionsService.findOne(id);
  }

  @Roles(Role.user, Role.manager)
  @Patch(':id')
  updateReaction(
    @Param('id') id: string,
    @Body({ schema: updateReactionSchema }) updateReactionDto: UpdateReactionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reactionsService.update(id, updateReactionDto, user);
  }

  @Roles(Role.user, Role.manager)
  @Delete(':id')
  removeReaction(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.reactionsService.remove(id, user);
  }
}
