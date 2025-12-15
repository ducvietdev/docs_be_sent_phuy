import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDTO } from './dto/create-user.dto';
import { SignupResponse } from './user';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UpdateUserDTO } from './dto/update-user.dto';
import { AssignRoleDTO } from './dto/assign-role.dto';
import { User } from 'src/entity/user.entity';
import { Role } from 'src/entity/role.entity';
import { UserRole } from 'src/entity/user-role.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Role)
    private roleRepository: Repository<Role>,

    @InjectRepository(UserRole)
    private userRoleRepository: Repository<UserRole>,

    private jwtService: JwtService,
  ) {}

  async getAllUsers(params: {
    page: number;
    pageSize: number;
    orderBy?: keyof User;
    role?: string;
  }): Promise<User[]> {
    const { page, pageSize, orderBy, role } = params;
    const query = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.userRoles', 'userRole')
      .leftJoinAndSelect('userRole.role', 'role');

    if (role) {
      query.andWhere('role.name = :role', { role });
    }

    if (orderBy) {
      query.orderBy(`user.${orderBy}`, 'ASC');
    }

    query.skip((page - 1) * pageSize).take(pageSize);

    return query.getMany();
  }

  async createUser(payload: CreateUserDTO): Promise<SignupResponse> {
    const existingUser = await this.userRepository.findOne({
      where: { email: payload.email },
    });
    if (existingUser) {
      throw new BadRequestException('User created with the email you provided');
    }

    const hash = await this.encryptPassword(payload.password, 10);
    const user = this.userRepository.create({ ...payload, password: hash });
    const savedUser = await this.userRepository.save(user);

    // Tự động gán vai trò USER mặc định
    const userRole = await this.roleRepository.findOne({
      where: { name: 'USER' },
    });
    if (userRole) {
      const userRoleAssignment = this.userRoleRepository.create({
        user: savedUser,
        role: userRole,
      });
      await this.userRoleRepository.save(userRoleAssignment);
    }

    return { email: savedUser.email, id: savedUser.id };
  }

  async updateUser(id: string, updateUserDto: UpdateUserDTO): Promise<User> {
    await this.userRepository.update(id, updateUserDto);
    return this.userRepository.findOneByOrFail({ id });
  }

  async deleteUser(id: string): Promise<User> {
    const user = await this.userRepository.findOneByOrFail({ id });
    await this.userRepository.remove(user);
    return user;
  }

  async getUserById(id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async blockUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException(`User with id ${userId} not found`);
    }
    user.blocked = !user.blocked;
    return this.userRepository.save(user);
  }

  async assignRole(dto: AssignRoleDTO) {
    const { userId, roleId } = dto;

    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('User not found');

    const role = await this.roleRepository.findOneBy({ id: roleId });
    if (!role) throw new NotFoundException('Role not found');

    // Kiểm tra xem user đã có role này chưa
    const existingUserRole = await this.userRoleRepository.findOne({
      where: { userId, roleId },
    });

    if (existingUserRole) {
      throw new BadRequestException('User already has this role');
    }

    const userRole = this.userRoleRepository.create({
      user,
      role,
    });
    return await this.userRoleRepository.save(userRole);
  }

  async uploadAvatar(userId: string, avatarUrl: string): Promise<User> {
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.avatarUrl = avatarUrl;
    return this.userRepository.save(user);
  }

  async encryptPassword(plainText: string, saltRounds: number) {
    return await bcrypt.hash(plainText, saltRounds);
  }

  async decryptPassword(plainText: string, hash: string) {
    return await bcrypt.compare(plainText, hash);
  }
}
