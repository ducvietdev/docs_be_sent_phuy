import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateDocumentTypeDto {
  @ApiProperty({
    example: 'Tài liệu kỹ thuật',
    description: 'Tên loại tài liệu',
  })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({
    example: 'Các tài liệu liên quan đến kỹ thuật',
    description: 'Mô tả loại tài liệu',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;
}
