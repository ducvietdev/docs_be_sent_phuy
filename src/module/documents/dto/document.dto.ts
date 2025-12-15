import {
  IsOptional,
  IsString,
  IsArray,
  IsInt,
  Min,
  IsNumber,
} from 'class-validator';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UploadDocumentDto {
  @ApiPropertyOptional({
    description: 'Tiêu đề tài liệu',
    example: 'Hướng dẫn sử dụng hệ thống',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    description: 'Tác giả tài liệu',
    example: 'Nguyễn Văn A',
  })
  @IsOptional()
  @IsString()
  author?: string;

  @ApiPropertyOptional({
    description: 'ID loại tài liệu từ bảng document_types',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  documentTypeId?: number;

  @ApiPropertyOptional({
    description: 'Mô tả tài liệu',
    example: 'Tài liệu hướng dẫn sử dụng hệ thống',
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateDocumentDto {
  @ApiPropertyOptional({
    description: 'Tiêu đề tài liệu',
    example: 'Hướng dẫn sử dụng hệ thống',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    description: 'Tác giả tài liệu',
    example: 'Nguyễn Văn A',
  })
  @IsOptional()
  @IsString()
  author?: string;

  @ApiPropertyOptional({
    description: 'ID loại tài liệu từ bảng document_types',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  documentTypeId?: number;

  @ApiPropertyOptional({
    description: 'Mô tả tài liệu',
    example: 'Tài liệu hướng dẫn sử dụng hệ thống',
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class SearchDocumentDto {
  @ApiPropertyOptional({
    description: 'Tìm kiếm theo tiêu đề',
    example: 'hướng dẫn',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    description: 'Tìm kiếm theo tác giả',
    example: 'Nguyễn Văn A',
  })
  @IsOptional()
  @IsString()
  author?: string;

  @ApiPropertyOptional({
    description: 'Tìm kiếm theo tên loại tài liệu',
    example: 'Tài liệu kỹ thuật',
  })
  @IsOptional()
  @IsString()
  documentType?: string;

  @ApiPropertyOptional({
    description: 'Tìm kiếm theo ID loại tài liệu',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  documentTypeId?: number;

  @ApiPropertyOptional({
    description: 'Tìm kiếm theo tên file',
    example: 'document.pdf',
  })
  @IsOptional()
  @IsString()
  filename?: string;

  @ApiPropertyOptional({
    description:
      'Từ khóa tìm kiếm chung (tìm trong tiêu đề, tác giả, mô tả, tên file)',
    example: 'hướng dẫn',
  })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ example: 1, description: 'Số trang', minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({
    example: 10,
    description: 'Số lượng mỗi trang',
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 10;
}

export class DocumentResponseDto {
  id: string;
  title?: string;
  author?: string;
  documentType?: string;
  documentTypeName?: string;
  filename: string;
  originalName: string;
  path: string;
  size: number;
  mimetype: string;
  description?: string;
  uploadDate: Date;
  updatedAt: Date;
}

export class DeleteDocumentsDto {
  @ApiPropertyOptional({
    description: 'Danh sách ID tài liệu cần xóa',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
  })
  @IsArray()
  @IsString({ each: true })
  documentIds: string[];
}
