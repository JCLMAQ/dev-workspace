import { ApiProperty } from '@nestjs/swagger';
import type { ProjectSummary } from '@workspace/shared-types';

export class ProjectResponse implements ProjectSummary {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;
}
