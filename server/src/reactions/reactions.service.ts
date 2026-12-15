import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { buildPagination, toPaginatedResult } from '../common/helpers/pagination.helpers.js';
import { buildOrderBy } from '../common/helpers/pagination.helpers.js';
import {
  assertOwner,
  type CurrentUser,
} from '../common/helpers/ownership.helpers.js';
import type { CreateReactionDto } from './dto/create-reaction.dto.js';
import { ReactionType } from '../generated/prisma/enums.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
import type { UpdateReactionDto } from './dto/update-reaction.dto.js';

@Injectable()
export class ReactionsService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateReactionDto, user: CurrentUser) {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: data.eventId },
        select: { organizerId: true },
      });

      if (!event) {
        throw new NotFoundException(`Evento con id ${data.eventId} no encontrado`);
      }

      if (event.organizerId === user.id) {
        throw new BadRequestException(
          'No puede validar sus propios eventos.',
        );
      }

      const existing = await tx.reaction.findUnique({
        where: {
          userId_eventId: {
            userId: user.id,
            eventId: data.eventId,
          },
        },
      });

      if (existing) {
        throw new ConflictException(
          'Ya existe una reacción de este usuario para el evento.',
        );
      }

      const reaction = await tx.reaction.create({
        data: { ...data, userId: user.id },
      });

      await tx.event.update({
        where: { id: data.eventId },
        data:
          data.type === ReactionType.positive
            ? { positive: { increment: 1 } }
            : { negative: { increment: 1 } },
      });

      return reaction;
    });
  }

  async findAll(query: PaginationQueryDto) {
    const { page, limit, skip, take } = buildPagination(query.page, query.limit);
    // eventId y userId son UUID: no admiten `contains`/`mode: insensitive`.
    const where = !query.search
      ? undefined
      : UUID_PATTERN.test(query.search)
        ? {
            OR: [
              { id: { equals: query.search } },
              { eventId: { equals: query.search } },
              { userId: { equals: query.search } },
            ],
          }
        : { id: { in: [] } };
    const orderBy = buildOrderBy(
      query.sort,
      query.order,
      ['created_at', 'type'] as const,
      'created_at',
    );

    const [total, data] = await Promise.all([
      this.prisma.reaction.count({ where }),
      this.prisma.reaction.findMany({ where, skip, take, orderBy }),
    ]);

    return toPaginatedResult(data, total, page, limit);
  }

  async findOne(id: string) {
    const reaction = await this.prisma.reaction.findUnique({ where: { id } });

    if (!reaction) {
      throw new NotFoundException(`Reacción con id ${id} no encontrada`);
    }

    return reaction;
  }

  async update(id: string, data: UpdateReactionDto, user: CurrentUser) {
    const current = await this.findOne(id);
    assertOwner(
      current.userId,
      user,
      'Solo el autor o un administrador puede editar esta reacción',
    );

    return this.prisma.$transaction(async (tx) => {
      const reaction = await tx.reaction.update({ where: { id }, data });

      if (data.type && data.type !== current.type) {
        await tx.event.update({
          where: { id: current.eventId },
          data: {
            positive: {
              increment: data.type === ReactionType.positive ? 1 : -1,
            },
            negative: {
              increment: data.type === ReactionType.negative ? 1 : -1,
            },
          },
        });
      }

      return reaction;
    });
  }

  async remove(id: string, user: CurrentUser) {
    const current = await this.findOne(id);
    assertOwner(
      current.userId,
      user,
      'Solo el autor o un administrador puede eliminar esta reacción',
    );

    return this.prisma.$transaction(async (tx) => {
      const reaction = await tx.reaction.delete({ where: { id } });

      await tx.event.update({
        where: { id: current.eventId },
        data:
          current.type === ReactionType.positive
            ? { positive: { decrement: 1 } }
            : { negative: { decrement: 1 } },
      });

      return reaction;
    });
  }
}
