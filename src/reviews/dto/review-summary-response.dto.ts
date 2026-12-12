import {
  IsEnum,
  IsInt,
  Min,
  Max,
  IsObject,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export enum OverallFit {
  RUNS_SMALL = 'RUNS_SMALL',
  TRUE_TO_SIZE = 'TRUE_TO_SIZE',
  RUNS_LARGE = 'RUNS_LARGE',
  MIXED = 'MIXED',
}

export class FitDistributionDto {
  @ApiProperty({ description: 'Percentage (0–100).', example: 0 })
  @IsInt()
  @Min(0)
  @Max(100)
  RUNS_SMALL: number;

  @ApiProperty({ description: 'Percentage (0–100).', example: 0 })
  @IsInt()
  @Min(0)
  @Max(100)
  TRUE_TO_SIZE: number;

  @ApiProperty({ description: 'Percentage (0–100).', example: 0 })
  @IsInt()
  @Min(0)
  @Max(100)
  RUNS_LARGE: number;
}

export class FitSummaryDto {
  @ApiProperty({ example: 0 })
  @IsInt()
  totalResponses: number;

  @ApiProperty({
    enum: OverallFit,
    enumName: 'OverallFit',
    nullable: true,
    example: null,
  })
  @IsOptional()
  @IsEnum(OverallFit)
  overallFit: OverallFit | null;

  @ApiProperty({ type: () => FitDistributionDto })
  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionDto)
  distribution: FitDistributionDto;
}

export class ReviewSummaryResponseDto {
  @ApiProperty({
    description: 'Number of reviews for the product.',
    example: 6,
  })
  @IsInt()
  reviewCount: number;

  @ApiProperty({ type: () => FitSummaryDto })
  @IsObject()
  @ValidateNested()
  @Type(() => FitSummaryDto)
  fitSummary: FitSummaryDto;
}
