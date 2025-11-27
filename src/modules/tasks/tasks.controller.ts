import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CreateTaskDto } from './dto/create-task.dto';
import { SearchTasksDto } from './dto/search-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';
import type { Task } from './entities/task.entity';
import type { TaskListResponse } from './tasks.service';

type AuthenticatedRequest = Request & { user?: { sub: string } };

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  createTask(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateTaskDto,
  ): Promise<Task> {
    const userId = this.getUserId(request);
    return this.tasksService.createTask(userId, dto);
  }

  @Get()
  getTasks(
    @Req() request: AuthenticatedRequest,
    @Query() query: SearchTasksDto,
  ): Promise<TaskListResponse> {
    const userId = this.getUserId(request);
    return this.tasksService.listTasks(userId, query);
  }

  @Get(':taskId')
  getTaskById(
    @Req() request: AuthenticatedRequest,
    @Param('taskId') taskId: string,
  ): Promise<Task> {
    const userId = this.getUserId(request);
    return this.tasksService.getTask(userId, taskId);
  }

  @Patch(':taskId')
  updateTask(
    @Req() request: AuthenticatedRequest,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
  ): Promise<Task> {
    const userId = this.getUserId(request);
    return this.tasksService.updateTask(userId, taskId, dto);
  }

  @Delete(':taskId')
  async deleteTask(
    @Req() request: AuthenticatedRequest,
    @Param('taskId') taskId: string,
  ) {
    const userId = this.getUserId(request);
    await this.tasksService.deleteTask(userId, taskId);
    return { success: true };
  }

  private getUserId(request: AuthenticatedRequest) {
    const userId = request.user?.sub;
    if (!userId) {
      throw new UnauthorizedException('Missing authentication context');
    }

    return userId;
  }
}
