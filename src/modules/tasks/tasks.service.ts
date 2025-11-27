import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';

import { CreateTaskDto } from './dto/create-task.dto';
import {
  SearchTasksDto,
  SortDirection,
  TaskSortableField,
} from './dto/search-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task, TaskStatus } from './entities/task.entity';

interface TaskListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface TaskListResponse {
  data: Task[];
  meta: TaskListMeta;
}

interface NormalizedQuery {
  search?: string;
  status?: TaskStatus;
  sortBy: TaskSortableField;
  sortDir: SortDirection;
  page: number;
  limit: number;
}

interface CachedEntry {
  expiresAt: number;
  payload: TaskListResponse;
}

@Injectable()
export class TasksService {
  private readonly tasks = new Map<string, Task>();
  private readonly cache = new Map<string, CachedEntry>();
  private readonly cacheTtlMs = 30_000;

  async createTask(userId: string, dto: CreateTaskDto): Promise<Task> {
    const now = new Date();
    const task: Task = {
      id: randomUUID(),
      title: dto.title,
      description: dto.description,
      status: dto.status ?? TaskStatus.PENDING,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      userId,
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.set(task.id, task);
    this.invalidateUserCache(userId);
    return task;
  }

  async listTasks(
    userId: string,
    query: SearchTasksDto,
  ): Promise<TaskListResponse> {
    const normalized = this.normalizeQuery(query);
    const cacheKey = this.buildCacheKey(userId, normalized);
    const cached = this.cache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.payload;
    }

    const filtered = this.applyFilters(userId, normalized);
    const sorted = this.sortTasks(filtered, normalized);
    const paged = this.applyPagination(sorted, normalized);

    this.cache.set(cacheKey, {
      expiresAt: Date.now() + this.cacheTtlMs,
      payload: paged,
    });

    return paged;
  }

  async getTask(userId: string, taskId: string): Promise<Task> {
    return this.getTaskOrThrow(userId, taskId);
  }

  async updateTask(
    userId: string,
    taskId: string,
    dto: UpdateTaskDto,
  ): Promise<Task> {
    const task = await this.getTaskOrThrow(userId, taskId);

    if (dto.title !== undefined) {
      task.title = dto.title;
    }
    if (dto.description !== undefined) {
      task.description = dto.description;
    }
    if (dto.status !== undefined) {
      task.status = dto.status;
    }
    if (dto.dueDate !== undefined) {
      task.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    }

    task.updatedAt = new Date();
    this.tasks.set(task.id, task);
    this.invalidateUserCache(userId);
    return task;
  }

  async deleteTask(userId: string, taskId: string): Promise<void> {
    const task = await this.getTaskOrThrow(userId, taskId);
    this.tasks.delete(task.id);
    this.invalidateUserCache(userId);
  }

  private applyFilters(userId: string, query: NormalizedQuery): Task[] {
    const tasks = [...this.tasks.values()].filter(
      (task) => task.userId === userId,
    );

    return tasks.filter((task) => {
      if (query.status && task.status !== query.status) {
        return false;
      }

      if (query.search) {
        const haystack =
          `${task.title} ${task.description ?? ''}`.toLowerCase();
        if (!haystack.includes(query.search)) {
          return false;
        }
      }

      return true;
    });
  }

  private sortTasks(tasks: Task[], query: NormalizedQuery) {
    const direction = query.sortDir === 'asc' ? 1 : -1;
    const statusRank: Record<TaskStatus, number> = {
      [TaskStatus.PENDING]: 1,
      [TaskStatus.IN_PROGRESS]: 2,
      [TaskStatus.COMPLETED]: 3,
    };

    return [...tasks].sort((a, b) => {
      let comparison = 0;

      if (query.sortBy === 'createdAt') {
        comparison = a.createdAt.getTime() - b.createdAt.getTime();
      } else if (query.sortBy === 'dueDate') {
        const fallback =
          query.sortDir === 'asc'
            ? Number.MAX_SAFE_INTEGER
            : Number.MIN_SAFE_INTEGER;
        const aTime = a.dueDate ? a.dueDate.getTime() : fallback;
        const bTime = b.dueDate ? b.dueDate.getTime() : fallback;
        comparison = aTime - bTime;
      } else if (query.sortBy === 'status') {
        comparison = statusRank[a.status] - statusRank[b.status];
      }

      if (comparison === 0) {
        comparison = a.createdAt.getTime() - b.createdAt.getTime();
      }

      return comparison * direction;
    });
  }

  private applyPagination(
    tasks: Task[],
    query: NormalizedQuery,
  ): TaskListResponse {
    const total = tasks.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
    const startIndex = (query.page - 1) * query.limit;
    const data = tasks.slice(startIndex, startIndex + query.limit);

    return {
      data,
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPreviousPage: query.page > 1,
      },
    };
  }

  private getTaskOrThrow(userId: string, taskId: string) {
    const task = this.tasks.get(taskId);
    if (!task || task.userId !== userId) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  private normalizeQuery(query: SearchTasksDto): NormalizedQuery {
    return {
      search: query.search?.trim().toLowerCase() || undefined,
      status: query.status,
      sortBy: query.sortBy ?? 'createdAt',
      sortDir: query.sortDir ?? 'desc',
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    };
  }

  private buildCacheKey(userId: string, query: NormalizedQuery) {
    return [
      userId,
      query.search ?? 'all',
      query.status ?? 'all',
      query.sortBy,
      query.sortDir,
      query.page,
      query.limit,
    ].join('::');
  }

  private invalidateUserCache(userId: string) {
    for (const key of this.cache.keys()) {
      if (key.startsWith(`${userId}::`)) {
        this.cache.delete(key);
      }
    }
  }
}
