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

export enum OverallFit {
  RUNS_SMALL = 'RUNS_SMALL',
  TRUE_TO_SIZE = 'TRUE_TO_SIZE',
  RUNS_LARGE = 'RUNS_LARGE',
  MIXED = 'MIXED',
}

export class FitDistributionDto {
  @IsInt()
  @Min(0)
  @Max(100)
  RUNS_SMALL: number;

  @IsInt()
  @Min(0)
  @Max(100)
  TRUE_TO_SIZE: number;

  @IsInt()
  @Min(0)
  @Max(100)
  RUNS_LARGE: number;
}

export class FitSummaryDto {
  @IsInt()
  totalResponses: number;

  @IsOptional()
  @IsEnum(OverallFit)
  overallFit: OverallFit | null;

  @IsObject()
  @ValidateNested()
  @Type(() => FitDistributionDto)
  distribution: FitDistributionDto;
}

export class ReviewSummaryResponseDto {
  @IsInt()
  reviewCount: number;

  @IsObject()
  @ValidateNested()
  @Type(() => FitSummaryDto)
  fitSummary: FitSummaryDto;
}
