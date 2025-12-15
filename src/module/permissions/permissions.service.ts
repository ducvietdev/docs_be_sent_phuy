import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Permission } from 'src/entity/permission.entity';
import { Repository, FindManyOptions } from 'typeorm';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
  ) {}

  async getAllPermissions(params: {
    page?: number;
    pageSize?: number;
    where?: Partial<Permission>;
    orderBy?: { [P in keyof Permission]?: 'ASC' | 'DESC' };
  } = {}): Promise<Permission[]> {
    const { page = 1, pageSize = 10, where = {}, orderBy = {} } = params;
    const skip = (page - 1) * pageSize;
    const take = pageSize;

    const options: FindManyOptions<Permission> = {
      where,
      take,
      skip,
      order: orderBy,
      relations: ['rolePermissions', 'rolePermissions.role'], // tương đương include Prisma
    };

    return await this.permissionRepository.find(options);
  }
}
