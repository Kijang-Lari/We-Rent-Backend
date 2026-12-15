import { ApiProperty } from '@nestjs/swagger';
import { FitFeedback as FitFeedbackValues } from '../../../generated/prisma/enums';
import type { FitFeedback } from '../../../generated/prisma/enums';

export class ReviewResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty({
    enum: Object.values(FitFeedbackValues),
    nullable: true,
  })
  fitFeedback!: FitFeedback | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;
}
