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

export class FitDistributionItemDto {
  @ApiProperty({
    description: 'Number of responses for this fit option.',
    example: 2,
  })
  @Min(0)
  @IsInt()
  count: number;

  @ApiProperty({
    description: 'Percentage of total responses (0–100).',
    example: 20,
  })
  @IsInt()
  @Min(0)
  @Max(100)
  percentage: number;
}

export class FitDistributionDto {
  @ApiProperty({
    type: () => FitDistributionItemDto,
    example: { count: 2, percentage: 20 },
  })
  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionItemDto)
  RUNS_SMALL: FitDistributionItemDto;

  @ApiProperty({
    type: () => FitDistributionItemDto,
    example: { count: 7, percentage: 70 },
  })
  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionItemDto)
  TRUE_TO_SIZE: FitDistributionItemDto;

  @ApiProperty({
    type: () => FitDistributionItemDto,
    example: { count: 1, percentage: 10 },
  })
  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionItemDto)
  RUNS_LARGE: FitDistributionItemDto;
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
