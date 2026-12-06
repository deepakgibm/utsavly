import {
  Body,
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
import { CollaboratorPermission } from '@utsavly/shared';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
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

  @IsString()
  @IsOptional()
  @MaxLength(100)
  assignedName?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsEnum(TaskPriority)
  @IsOptional()
  priority?: TaskPriority;

  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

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

  @IsString()
  @IsOptional()
  @MaxLength(100)
  assignedName?: string | null;

  @IsDateString()
  @IsOptional()
  dueDate?: string | null;

  @IsEnum(TaskPriority)
  @IsOptional()
  priority?: TaskPriority;

  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  privateNotes?: string | null;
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

  async listTasks(eventId: string, query: TaskFilterDto) {
    const now = new Date();
    const where: Prisma.PlanningTaskWhereInput = {
      eventId,
      deletedAt: null,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.functionId ? { functionId: query.functionId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.overdue === 'true'
        ? { dueDate: { lt: now }, status: { not: TaskStatus.COMPLETED } }
        : {}),
    };

    const [tasks, allCounts] = await Promise.all([
      this.prisma.planningTask.findMany({
        where,
        include: {
          category: true,
          eventFunction: { select: { id: true, title: true } },
        },
        orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.planningTask.findMany({
        where: { eventId, deletedAt: null },
        select: { status: true, dueDate: true },
      }),
    ]);

    const total = allCounts.length;
    const completed = allCounts.filter((t) => t.status === TaskStatus.COMPLETED).length;
    const inProgress = allCounts.filter((t) => t.status === TaskStatus.IN_PROGRESS).length;
    const todo = allCounts.filter((t) => t.status === TaskStatus.TODO).length;
    const overdue = allCounts.filter(
      (t) => t.status !== TaskStatus.COMPLETED && t.dueDate && t.dueDate < now,
    ).length;

    return {
      summary: {
        total,
        completed,
        inProgress,
        todo,
        overdue,
        completionPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
      },
      items: tasks,
    };
  }

  async createTask(eventId: string, userId: string, dto: CreateTaskDto) {
    return this.prisma.planningTask.create({
      data: {
        eventId,
        createdById: userId,
        categoryId: dto.categoryId || null,
        functionId: dto.functionId || null,
        assignedUserId: dto.assignedUserId || null,
        assignedName: dto.assignedName?.trim() || null,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        priority: dto.priority ?? TaskPriority.MEDIUM,
        status: dto.status ?? TaskStatus.TODO,
        privateNotes: dto.privateNotes?.trim() || null,
        completedAt: dto.status === TaskStatus.COMPLETED ? new Date() : null,
      },
      include: { category: true, eventFunction: { select: { id: true, title: true } } },
    });
  }

  async updateTask(eventId: string, taskId: string, dto: UpdateTaskDto) {
    const existing = await this.prisma.planningTask.findFirst({
      where: { id: taskId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Task not found');

    return this.prisma.planningTask.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.functionId !== undefined ? { functionId: dto.functionId } : {}),
        ...(dto.assignedUserId !== undefined ? { assignedUserId: dto.assignedUserId } : {}),
        ...(dto.assignedName !== undefined ? { assignedName: dto.assignedName?.trim() || null } : {}),
        ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate ? new Date(dto.dueDate) : null } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.status !== undefined
          ? {
              status: dto.status,
              completedAt: dto.status === TaskStatus.COMPLETED ? new Date() : null,
            }
          : {}),
        ...(dto.privateNotes !== undefined ? { privateNotes: dto.privateNotes?.trim() || null } : {}),
      },
      include: { category: true, eventFunction: { select: { id: true, title: true } } },
    });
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
}

@Module({
  controllers: [PlanningController],
  providers: [PlanningService],
})
export class PlanningModule {}
