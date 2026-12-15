import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { EventsService } from './events.service.js';
import { createEventSchema, type CreateEventDto } from './dto/create-event.dto.js';
import { updateEventSchema, type UpdateEventDto } from './dto/update-event.dto.js';
import { paginationQuerySchema, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/interfaces/authuser.interface.js';
import { Role } from '../generated/prisma/enums.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Roles(Role.user, Role.manager)
  @Post()
  createEvent(
    @Body({ schema: createEventSchema }) createEventDto: CreateEventDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.eventsService.create(createEventDto, user);
  }

  @Public()
  @Get()
  getAllEvents(@Query({ schema: paginationQuerySchema }) query: PaginationQueryDto) {
    return this.eventsService.findAll(query);
  }

  @Public()
  @Get(':id')
  getEvent(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Roles(Role.user, Role.manager)
  @Patch(':id')
  updateEvent(
    @Param('id') id: string,
    @Body({ schema: updateEventSchema }) updateEventDto: UpdateEventDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.eventsService.update(id, updateEventDto, user);
  }

  @Roles(Role.user, Role.manager)
  @Delete(':id')
  removeEvent(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.eventsService.remove(id, user);
  }
}
