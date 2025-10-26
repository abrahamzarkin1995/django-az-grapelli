import { IsString, IsNumber, IsOptional, IsEnum, Min, Max } from 'class-validator';

export class EndCallDto {
  @IsString()
  call_id: string;

  @IsNumber()
  @Min(0)
  duration_s: number;

  @IsOptional()
  @IsNumber()
  @Min(1.0)
  @Max(5.0)
  mos?: number;

  @IsOptional()
  @IsEnum(['completed', 'failed', 'busy', 'no_answer', 'cancelled'])
  disconnect_cause?: 'completed' | 'failed' | 'busy' | 'no_answer' | 'cancelled';

  @IsOptional()
  @IsString()
  quality_metrics?: string; // JSON string
}
