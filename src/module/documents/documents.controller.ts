import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Query,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  Res,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Response } from 'express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { DocumentsService } from './documents.service';
import { Public } from '../../decorator/public.decorator';
import {
  UploadDocumentDto,
  UpdateDocumentDto,
  SearchDocumentDto,
  DocumentResponseDto,
  DeleteDocumentsDto,
} from './dto/document.dto';

// Cấu hình multer để upload file
const multerConfig = {
  storage: diskStorage({
    destination: './uploads/doc',
    filename: (req, file, cb) => {
      const randomName = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, `${randomName}${extname(file.originalname)}`);
    },
  }),
  fileFilter: (req, file, cb) => {
    // Chấp nhận tất cả các loại file
    cb(null, true);
  },
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
};

@ApiBearerAuth('access-token')
@ApiTags('Documents')
@Controller('documents')
@Public() // Module này không cần authentication
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload một tài liệu' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        title: {
          type: 'string',
        },
        author: {
          type: 'string',
        },
        documentTypeId: {
          type: 'number',
          description: 'ID của loại tài liệu từ bảng document_types',
        },
        description: {
          type: 'string',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Upload thành công',
    type: DocumentResponseDto,
  })
  @UseInterceptors(FileInterceptor('file', multerConfig))
  async uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadDto: UploadDocumentDto,
  ): Promise<DocumentResponseDto> {
    return this.documentsService.uploadDocument(
      file,
      undefined,
      uploadDto.description,
      uploadDto.title,
      uploadDto.author,
      uploadDto.documentTypeId,
    );
  }

  @Post('upload-multiple')
  @ApiOperation({ summary: 'Upload nhiều tài liệu cùng lúc' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
        title: {
          type: 'string',
        },
        author: {
          type: 'string',
        },
        documentTypeId: {
          type: 'number',
          description: 'ID của loại tài liệu từ bảng document_types',
        },
        description: {
          type: 'string',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Upload thành công',
    type: [DocumentResponseDto],
  })
  @UseInterceptors(FilesInterceptor('files', 10, multerConfig)) // Tối đa 10 files
  async uploadMultipleDocuments(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() uploadDto: UploadDocumentDto,
  ): Promise<DocumentResponseDto[]> {
    return this.documentsService.uploadMultipleDocuments(
      files,
      uploadDto.description,
      uploadDto.title,
      uploadDto.author,
      uploadDto.documentTypeId,
    );
  }

  @Get()
  @ApiOperation({
    summary: 'Lấy danh sách tài liệu (có phân trang và tìm kiếm)',
  })
  @ApiResponse({
    status: 200,
    description: 'Thành công',
  })
  async getAllDocuments(@Query() searchDto: SearchDocumentDto) {
    return this.documentsService.findAllDocuments(searchDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết một tài liệu' })
  @ApiResponse({
    status: 200,
    description: 'Thành công',
    type: DocumentResponseDto,
  })
  async getDocument(@Param('id') id: string): Promise<DocumentResponseDto> {
    return this.documentsService.findDocumentById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật thông tin tài liệu' })
  @ApiResponse({
    status: 200,
    description: 'Cập nhật thành công',
    type: DocumentResponseDto,
  })
  async updateDocument(
    @Param('id') id: string,
    @Body() updateDto: UpdateDocumentDto,
  ): Promise<DocumentResponseDto> {
    return this.documentsService.updateDocument(id, updateDto);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Tải xuống tài liệu' })
  @ApiResponse({ status: 200, description: 'File được tải xuống' })
  async downloadDocument(
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    const document = await this.documentsService.findDocumentById(id);
    const fileContent = await this.documentsService.getDocumentContent(id);

    res.set({
      'Content-Type': document.mimetype,
      'Content-Disposition': `attachment; filename=\"${document.originalName}\"`,
      'Content-Length': document.size.toString(),
    });

    res.send(fileContent);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa một tài liệu' })
  @ApiResponse({ status: 200, description: 'Xóa thành công' })
  async deleteDocument(@Param('id') id: string): Promise<{ message: string }> {
    await this.documentsService.deleteDocument(id);
    return { message: 'Xóa tài liệu thành công' };
  }

  @Delete('multiple/delete')
  @ApiOperation({ summary: 'Xóa nhiều tài liệu' })
  @ApiResponse({ status: 200, description: 'Xóa thành công' })
  async deleteMultipleDocuments(
    @Body() deleteDto: DeleteDocumentsDto,
  ): Promise<{ message: string }> {
    await this.documentsService.deleteMultipleDocuments(deleteDto.documentIds);
    return {
      message: `Xóa ${deleteDto.documentIds.length} tài liệu thành công`,
    };
  }

  @Delete('all/delete')
  @ApiOperation({ summary: 'Xóa tất cả tài liệu' })
  @ApiResponse({ status: 200, description: 'Xóa thành công' })
  async deleteAllDocuments(): Promise<{ message: string }> {
    await this.documentsService.deleteAllDocuments();
    return { message: 'Xóa tất cả tài liệu thành công' };
  }
}
