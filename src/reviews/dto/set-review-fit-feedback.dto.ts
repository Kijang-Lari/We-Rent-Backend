import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { FitFeedback as FitFeedbackValues } from '../../../generated/prisma/enums';
import type { FitFeedback } from '../../../generated/prisma/enums';

export class SetReviewFitFeedbackDto {
  @ApiProperty({
    description: 'Fit feedback for this review. Use null to clear it.',
    enum: Object.values(FitFeedbackValues),
    nullable: true,
    example: FitFeedbackValues.TRUE_TO_SIZE,
  })
  @IsIn([...Object.values(FitFeedbackValues), null])
  fitFeedback!: FitFeedback | null;
}
