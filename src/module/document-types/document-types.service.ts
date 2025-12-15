import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { DocumentType } from '../../entity/document-type.entity';
import { CreateDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateDocumentTypeDto } from './dto/update-document-type.dto';
import { PaginationDto } from './dto/pagination.dto';

@Injectable()
export class DocumentTypesService {
  constructor(
    @InjectRepository(DocumentType)
    private documentTypeRepository: Repository<DocumentType>,
  ) {}

  async create(
    createDocumentTypeDto: CreateDocumentTypeDto,
  ): Promise<DocumentType> {
    // Kiểm tra tên đã tồn tại chưa
    const existing = await this.documentTypeRepository.findOne({
      where: { name: createDocumentTypeDto.name },
    });

    if (existing) {
      throw new ConflictException('Tên loại tài liệu đã tồn tại');
    }

    const documentType = this.documentTypeRepository.create(
      createDocumentTypeDto,
    );
    return await this.documentTypeRepository.save(documentType);
  }

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 10, search } = paginationDto;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.name = Like(`%${search}%`);
    }

    const [data, total] = await this.documentTypeRepository.findAndCount({
      where,
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<DocumentType> {
    const documentType = await this.documentTypeRepository.findOne({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException('Không tìm thấy loại tài liệu');
    }

    return documentType;
  }

  async update(
    id: number,
    updateDocumentTypeDto: UpdateDocumentTypeDto,
  ): Promise<DocumentType> {
    const documentType = await this.findOne(id);

    // Nếu đổi tên, kiểm tra tên mới đã tồn tại chưa
    if (
      updateDocumentTypeDto.name &&
      updateDocumentTypeDto.name !== documentType.name
    ) {
      const existing = await this.documentTypeRepository.findOne({
        where: { name: updateDocumentTypeDto.name },
      });

      if (existing) {
        throw new ConflictException('Tên loại tài liệu đã tồn tại');
      }
    }

    Object.assign(documentType, updateDocumentTypeDto);
    return await this.documentTypeRepository.save(documentType);
  }

  async remove(id: number): Promise<void> {
    const documentType = await this.findOne(id);
    await this.documentTypeRepository.remove(documentType);
  }
}
