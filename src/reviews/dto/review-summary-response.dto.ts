import {
  IsString,
  IsEnum,
  IsInt,
  IsNumber,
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
    description:
      'Number of reviews that chose this fit option. Reviews without fit ' +
      'feedback are not counted.',
    example: 1,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  count: number;

  @ApiProperty({
    type: Number,
    description:
      'Share of totalResponses in percent, with at most two decimals ' +
      '(0–100). When totalResponses > 0 the three percentages add up to ' +
      'exactly 100.00 (largest-remainder rounding, see docs/api.md). ' +
      'All percentages are 0 when totalResponses is 0.',
    example: 16.67,
    minimum: 0,
    maximum: 100,
  })
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  percentage: number;
}

export class FitDistributionDto {
  @ApiProperty({
    type: () => FitDistributionItemDto,
    example: { count: 1, percentage: 16.67 },
  })
  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionItemDto)
  RUNS_SMALL: FitDistributionItemDto;

  @ApiProperty({
    type: () => FitDistributionItemDto,
    example: { count: 4, percentage: 66.67 },
  })
  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionItemDto)
  TRUE_TO_SIZE: FitDistributionItemDto;

  @ApiProperty({
    type: () => FitDistributionItemDto,
    example: { count: 1, percentage: 16.66 },
  })
  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionItemDto)
  RUNS_LARGE: FitDistributionItemDto;
}

export class FitSummaryDto {
  @ApiProperty({
    description:
      'Number of reviews with fit feedback (RUNS_SMALL, TRUE_TO_SIZE or ' +
      'RUNS_LARGE). Reviews without fit feedback are excluded, so this can ' +
      'be lower than reviewCount.',
    example: 6,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  totalResponses: number;

  @ApiProperty({
    enum: OverallFit,
    enumName: 'OverallFit',
    nullable: true,
    description:
      'The fit option with the highest count. MIXED when two or three ' +
      'options share the highest count. null when totalResponses is 0.',
    example: OverallFit.TRUE_TO_SIZE,
  })
  @IsOptional()
  @IsEnum(OverallFit)
  overallFit: OverallFit | null;

  @ApiProperty({
    type: () => FitDistributionDto,
    description: 'Count and percentage for each fit option.',
  })
  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionDto)
  distribution: FitDistributionDto;
}

export class ReviewSummaryResponseDto {
  @ApiProperty({
    description: 'Product ID',
    example: '00000000-0000-4000-a000-000000000002',
  })
  @IsString()
  productId: string;

  @ApiProperty({
    description:
      'Number of reviews for the product, including reviews without fit ' +
      'feedback.',
    example: 7,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  reviewCount: number;

  @ApiProperty({ type: () => FitSummaryDto })
  @IsObject()
  @ValidateNested()
  @Type(() => FitSummaryDto)
  fitSummary: FitSummaryDto;
}
