import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Prisma, TaskPriority, TaskStatus } from '@prisma/client';
import { CollaboratorPermission, DEFAULT_CHECKLIST_TEMPLATES } from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import * as crypto from 'crypto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

class CreateTaskDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  description?: string;

  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @IsUUID()
  @IsOptional()
  functionId?: string;

  @IsUUID()
  @IsOptional()
  assignedUserId?: string;

  @IsUUID()
  @IsOptional()
  eventVendorId?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  assignedName?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsEnum(TaskPriority)
  @IsOptional()
  priority?: TaskPriority;

  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  estimatedCost?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(3)
  currency?: string;

  @IsArray()
  @IsOptional()
  attachments?: Array<{ mediaAssetId: string; fileName?: string; mimeType?: string }>;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  privateNotes?: string;
}

class UpdateTaskDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  description?: string;

  @IsUUID()
  @IsOptional()
  categoryId?: string | null;

  @IsUUID()
  @IsOptional()
  functionId?: string | null;

  @IsUUID()
  @IsOptional()
  assignedUserId?: string | null;

  @IsUUID()
  @IsOptional()
  eventVendorId?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  assignedName?: string | null;

  @IsDateString()
  @IsOptional()
  startDate?: string | null;

  @IsDateString()
  @IsOptional()
  dueDate?: string | null;

  @IsEnum(TaskPriority)
  @IsOptional()
  priority?: TaskPriority;

  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  estimatedCost?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(3)
  currency?: string;

  @IsArray()
  @IsOptional()
  attachments?: Array<{ mediaAssetId: string; fileName?: string; mimeType?: string }>;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  privateNotes?: string | null;
}

class AddTaskDependencyDto {
  @IsUUID()
  dependsOnTaskId!: string;
}

class ApplyChecklistTemplateDto {
  @IsString()
  templateSlug!: string;
}

class TaskFilterDto {
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @IsUUID()
  @IsOptional()
  functionId?: string;

  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @IsString()
  @IsOptional()
  overdue?: string;
}

@Injectable()
export class PlanningService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories(eventId: string) {
    return this.prisma.planningCategory.findMany({
      where: { eventId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createCategory(eventId: string, name: string) {
    const count = await this.prisma.planningCategory.count({ where: { eventId } });
    return this.prisma.planningCategory.create({
      data: { eventId, name: name.trim(), sortOrder: count + 1 },
    });
  }

  private async validateTaskRefs(
    eventId: string,
    refs: {
      functionId?: string | null;
      eventVendorId?: string | null;
      attachments?: Array<{ mediaAssetId: string; fileName?: string; mimeType?: string }>;
    },
  ) {
    if (refs.functionId) {
      const fn = await this.prisma.eventFunction.findFirst({
        where: { id: refs.functionId, eventId, deletedAt: null },
        select: { id: true },
      });
      if (!fn) throw new BadRequestException('Selected function does not belong to this event');
    }
    if (refs.eventVendorId) {
      const v = await this.prisma.eventVendor.findFirst({
        where: { id: refs.eventVendorId, eventId, deletedAt: null },
        select: { id: true },
      });
      if (!v) throw new BadRequestException('Selected vendor does not belong to this event');
    }
    if (refs.attachments && refs.attachments.length > 0) {
      const assetIds = refs.attachments.map((a) => a.mediaAssetId).filter(Boolean);
      const count = await this.prisma.mediaAsset.count({
        where: { id: { in: assetIds }, eventId, deletedAt: null },
      });
      if (count !== assetIds.length) {
        throw new BadRequestException('All attachments must belong to this event');
      }
    }
  }

  async listTasks(eventId: string, query: TaskFilterDto) {
    const now = new Date();
    const where: Prisma.PlanningTaskWhereInput = {
      eventId,
      deletedAt: null,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.functionId ? { functionId: query.functionId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.overdue === 'true'
        ? {
            dueDate: { lt: now },
            status: { notIn: [TaskStatus.COMPLETED, TaskStatus.CANCELLED] },
          }
        : {}),
    };

    const [tasks, allCounts] = await Promise.all([
      this.prisma.planningTask.findMany({
        where,
        include: {
          category: true,
          eventFunction: { select: { id: true, title: true } },
          eventVendor: { select: { id: true, vendorName: true, category: true } },
          blockedBy: {
            include: {
              dependsOnTask: { select: { id: true, title: true, status: true } },
            },
          },
          blocking: {
            include: {
              task: { select: { id: true, title: true, status: true } },
            },
          },
        },
        orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.planningTask.findMany({
        where: { eventId, deletedAt: null },
        select: { status: true, dueDate: true },
      }),
    ]);

    const active = allCounts.filter((t) => t.status !== TaskStatus.CANCELLED);
    const total = active.length;
    const completed = active.filter((t) => t.status === TaskStatus.COMPLETED).length;
    const inProgress = active.filter((t) => t.status === TaskStatus.IN_PROGRESS).length;
    const waitingConfirmation = active.filter(
      (t) => t.status === TaskStatus.WAITING_CONFIRMATION,
    ).length;
    const blocked = active.filter((t) => t.status === TaskStatus.BLOCKED).length;
    const todo = active.filter((t) => t.status === TaskStatus.TODO).length;
    const cancelled = allCounts.filter((t) => t.status === TaskStatus.CANCELLED).length;
    const overdue = active.filter(
      (t) => t.status !== TaskStatus.COMPLETED && t.dueDate && t.dueDate < now,
    ).length;

    return {
      summary: {
        total,
        completed,
        inProgress,
        waitingConfirmation,
        blocked,
        todo,
        cancelled,
        overdue,
        completionPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
      },
      items: tasks.map((t) => ({
        ...t,
        estimatedCost: t.estimatedCost ? Number(t.estimatedCost) : null,
      })),
    };
  }

  async createTask(eventId: string, userId: string, dto: CreateTaskDto) {
    await this.validateTaskRefs(eventId, {
      functionId: dto.functionId,
      eventVendorId: dto.eventVendorId,
      attachments: dto.attachments,
    });
    const created = await this.prisma.planningTask.create({
      data: {
        eventId,
        createdById: userId,
        categoryId: dto.categoryId || null,
        functionId: dto.functionId || null,
        assignedUserId: dto.assignedUserId || null,
        eventVendorId: dto.eventVendorId || null,
        assignedName: dto.assignedName?.trim() || null,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        priority: dto.priority ?? TaskPriority.MEDIUM,
        status: dto.status ?? TaskStatus.TODO,
        estimatedCost:
          dto.estimatedCost !== undefined && dto.estimatedCost !== null
            ? new Prisma.Decimal(dto.estimatedCost.toFixed(2))
            : null,
        currency: (dto.currency || 'INR').toUpperCase(),
        attachments: (dto.attachments || []) as Prisma.InputJsonValue,
        privateNotes: dto.privateNotes?.trim() || null,
        completedAt: dto.status === TaskStatus.COMPLETED ? new Date() : null,
      },
      include: {
        category: true,
        eventFunction: { select: { id: true, title: true } },
        eventVendor: { select: { id: true, vendorName: true, category: true } },
      },
    });
    return {
      ...created,
      estimatedCost: created.estimatedCost ? Number(created.estimatedCost) : null,
    };
  }

  async updateTask(eventId: string, taskId: string, dto: UpdateTaskDto) {
    const existing = await this.prisma.planningTask.findFirst({
      where: { id: taskId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Task not found');

    await this.validateTaskRefs(eventId, {
      functionId: dto.functionId,
      eventVendorId: dto.eventVendorId,
      attachments: dto.attachments,
    });

    const updated = await this.prisma.planningTask.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.functionId !== undefined ? { functionId: dto.functionId } : {}),
        ...(dto.assignedUserId !== undefined ? { assignedUserId: dto.assignedUserId } : {}),
        ...(dto.eventVendorId !== undefined ? { eventVendorId: dto.eventVendorId } : {}),
        ...(dto.assignedName !== undefined ? { assignedName: dto.assignedName?.trim() || null } : {}),
        ...(dto.startDate !== undefined
          ? { startDate: dto.startDate ? new Date(dto.startDate) : null }
          : {}),
        ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate ? new Date(dto.dueDate) : null } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.status !== undefined
          ? {
              status: dto.status,
              completedAt: dto.status === TaskStatus.COMPLETED ? new Date() : null,
            }
          : {}),
        ...(dto.estimatedCost !== undefined
          ? {
              estimatedCost:
                dto.estimatedCost !== null
                  ? new Prisma.Decimal(dto.estimatedCost.toFixed(2))
                  : null,
            }
          : {}),
        ...(dto.currency !== undefined ? { currency: dto.currency.toUpperCase() } : {}),
        ...(dto.attachments !== undefined
          ? { attachments: dto.attachments as Prisma.InputJsonValue }
          : {}),
        ...(dto.privateNotes !== undefined ? { privateNotes: dto.privateNotes?.trim() || null } : {}),
      },
      include: {
        category: true,
        eventFunction: { select: { id: true, title: true } },
        eventVendor: { select: { id: true, vendorName: true, category: true } },
      },
    });
    return {
      ...updated,
      estimatedCost: updated.estimatedCost ? Number(updated.estimatedCost) : null,
    };
  }

  async deleteTask(eventId: string, taskId: string) {
    const existing = await this.prisma.planningTask.findFirst({
      where: { id: taskId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Task not found');
    await this.prisma.planningTask.update({
      where: { id: taskId },
      data: { deletedAt: new Date() },
    });
    return { deleted: true };
  }

  async addDependency(eventId: string, taskId: string, dependsOnTaskId: string) {
    if (taskId === dependsOnTaskId) {
      throw new BadRequestException('A task cannot depend on itself');
    }
    const [task, target] = await Promise.all([
      this.prisma.planningTask.findFirst({ where: { id: taskId, eventId, deletedAt: null } }),
      this.prisma.planningTask.findFirst({ where: { id: dependsOnTaskId, eventId, deletedAt: null } }),
    ]);
    if (!task || !target) {
      throw new NotFoundException('Both tasks must belong to this event');
    }

    const existingDeps = await this.prisma.taskDependency.findMany({
      where: { eventId },
      select: { taskId: true, dependsOnTaskId: true },
    });
    if (existingDeps.some((d) => d.taskId === taskId && d.dependsOnTaskId === dependsOnTaskId)) {
      throw new ConflictException('Dependency already exists');
    }

    // BFS from dependsOnTaskId to detect whether taskId is already an upstream ancestor -> cycle
    const adj = new Map<string, string[]>();
    for (const d of existingDeps) {
      const list = adj.get(d.taskId) || [];
      list.push(d.dependsOnTaskId);
      adj.set(d.taskId, list);
    }
    const visited = new Set<string>();
    const queue = [dependsOnTaskId];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === taskId) {
        throw new ConflictException('Circular task dependency detected');
      }
      if (visited.has(curr)) continue;
      visited.add(curr);
      for (const nxt of adj.get(curr) || []) {
        queue.push(nxt);
      }
    }

    return this.prisma.taskDependency.create({
      data: {
        id: crypto.randomUUID(),
        eventId,
        taskId,
        dependsOnTaskId,
      },
      include: {
        dependsOnTask: { select: { id: true, title: true, status: true } },
      },
    });
  }

  async removeDependency(eventId: string, taskId: string, dependsOnTaskId: string) {
    await this.prisma.taskDependency.deleteMany({
      where: { eventId, taskId, dependsOnTaskId },
    });
    return { deleted: true };
  }

  async listChecklistTemplates() {
    const dbTemplates = await this.prisma.checklistTemplate.findMany({
      where: { isActive: true },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { name: 'asc' },
    });
    if (dbTemplates.length > 0) return dbTemplates;
    return DEFAULT_CHECKLIST_TEMPLATES;
  }

  async applyChecklistTemplate(eventId: string, userId: string, templateSlug: string) {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      include: {
        functions: { where: { deletedAt: null }, select: { id: true, title: true } },
        planningCategories: { select: { id: true, name: true } },
        planningTasks: { where: { deletedAt: null }, select: { title: true } },
      },
    });
    if (!event) throw new NotFoundException('Event not found');

    const dbTpl = await this.prisma.checklistTemplate.findUnique({
      where: { slug: templateSlug },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    const fallbackTpl = DEFAULT_CHECKLIST_TEMPLATES.find((t) => t.slug === templateSlug);
    const items = dbTpl?.items || fallbackTpl?.items;
    if (!items || items.length === 0) {
      throw new NotFoundException('Checklist template not found');
    }

    const baseDate = event.mainEventDate || event.startDate;
    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const existingTitles = new Set(event.planningTasks.map((t) => t.title.trim().toLowerCase()));
    const categoryMap = new Map(event.planningCategories.map((c) => [c.name.toLowerCase(), c.id]));
    let maxCatOrder = event.planningCategories.length;

    const pastDueWarnings: string[] = [];
    let createdCount = 0;
    let skippedDuplicates = 0;

    for (const item of items) {
      const normalizedTitle = item.title.trim();
      if (existingTitles.has(normalizedTitle.toLowerCase())) {
        skippedDuplicates += 1;
        continue;
      }

      let catId = categoryMap.get(item.category.toLowerCase()) || null;
      if (!catId) {
        const createdCat = await this.prisma.planningCategory.create({
          data: {
            eventId,
            name: item.category,
            sortOrder: ++maxCatOrder,
          },
        });
        catId = createdCat.id;
        categoryMap.set(item.category.toLowerCase(), catId);
      }

      let functionId: string | null = null;
      if (item.functionMatchKey) {
        const matchedFn = event.functions.find((f) =>
          f.title.toLowerCase().includes(item.functionMatchKey!.toLowerCase()),
        );
        functionId = matchedFn?.id || null;
      }

      const calculatedDue = new Date(baseDate.getTime() + item.offsetDays * 86400000);
      if (calculatedDue < todayStart) {
        pastDueWarnings.push(
          `"${normalizedTitle}" (suggested ${calculatedDue.toISOString().slice(0, 10)}) falls in the past relative to event date.`,
        );
      }

      await this.prisma.planningTask.create({
        data: {
          eventId,
          createdById: userId,
          categoryId: catId,
          functionId,
          title: normalizedTitle,
          description: item.description || null,
          dueDate: calculatedDue,
          priority: item.priority as TaskPriority,
          status: TaskStatus.TODO,
        },
      });
      existingTitles.add(normalizedTitle.toLowerCase());
      createdCount += 1;
    }

    return {
      templateSlug,
      createdCount,
      skippedDuplicates,
      pastDueWarnings,
    };
  }
}

@ApiTags('Planning Checklist')
@Controller('events/:eventId/planning')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class PlanningController {
  constructor(private readonly planningService: PlanningService) {}

  @Get('categories')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'List private planning categories' })
  categories(@Param('eventId') eventId: string) {
    return this.planningService.listCategories(eventId);
  }

  @Post('categories')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Add a custom planning category' })
  addCategory(@Param('eventId') eventId: string, @Body() body: { name: string }) {
    return this.planningService.createCategory(eventId, body.name);
  }

  @Get('tasks')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'List private planning tasks with progress summary' })
  listTasks(@Param('eventId') eventId: string, @Query() query: TaskFilterDto) {
    return this.planningService.listTasks(eventId, query);
  }

  @Post('tasks')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Create a private planning task' })
  createTask(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateTaskDto,
  ) {
    return this.planningService.createTask(eventId, user.id, dto);
  }

  @Patch('tasks/:taskId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Update a planning task' })
  updateTask(
    @Param('eventId') eventId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.planningService.updateTask(eventId, taskId, dto);
  }

  @Delete('tasks/:taskId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Delete a planning task' })
  deleteTask(@Param('eventId') eventId: string, @Param('taskId') taskId: string) {
    return this.planningService.deleteTask(eventId, taskId);
  }

  @Post('tasks/:taskId/dependencies')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Link a prerequisite task dependency (M2M DAG validated)' })
  addDependency(
    @Param('eventId') eventId: string,
    @Param('taskId') taskId: string,
    @Body() dto: AddTaskDependencyDto,
  ) {
    return this.planningService.addDependency(eventId, taskId, dto.dependsOnTaskId);
  }

  @Delete('tasks/:taskId/dependencies/:dependsOnTaskId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Remove a prerequisite task dependency' })
  removeDependency(
    @Param('eventId') eventId: string,
    @Param('taskId') taskId: string,
    @Param('dependsOnTaskId') dependsOnTaskId: string,
  ) {
    return this.planningService.removeDependency(eventId, taskId, dependsOnTaskId);
  }

  @Get('templates')
  @ApiOperation({ summary: 'List culturally inclusive planning checklist templates' })
  listTemplates() {
    return this.planningService.listChecklistTemplates();
  }

  @Post('apply-template')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Generate timeline checklist tasks anchored to the main event date' })
  applyTemplate(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ApplyChecklistTemplateDto,
  ) {
    return this.planningService.applyChecklistTemplate(eventId, user.id, dto.templateSlug);
  }
}

@Module({
  controllers: [PlanningController],
  providers: [PlanningService],
})
export class PlanningModule {}
