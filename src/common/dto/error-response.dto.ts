import { ApiProperty } from '@nestjs/swagger';

// Body of the error responses thrown by Nest's HttpExceptions and the ValidationPipe
export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: ['quantity must not be less than 1'],
  })
  message!: string | string[];

  @ApiProperty({ example: 'Bad Request' })
  error!: string;
}
