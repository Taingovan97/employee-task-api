import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

import { TaskStatus } from '../entities/task.entity';

export type TaskSortableField = 'createdAt' | 'dueDate' | 'status';
export type SortDirection = 'asc' | 'desc';

export class SearchTasksDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsIn(['createdAt', 'dueDate', 'status'])
  sortBy?: TaskSortableField;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDir?: SortDirection;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;
}
