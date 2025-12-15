import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import * as jwt from 'jsonwebtoken';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Request } from 'express';
import { LoginDTO } from './dto/login.dto';
import { CreateUserDTO } from 'src/module/users/dto/create-user.dto';
import { ChangePasswordDTO } from './dto/change-password.dto';
import { SignupResponse } from 'src/module/users/user';
import { isValidEmail } from 'src/helper/util';
import { User } from 'src/entity/user.entity';
import { Role } from 'src/entity/role.entity';
import { UserRole } from 'src/entity/user-role.entity';
import { Blacklist } from 'src/entity/blacklist.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Role) private roleRepo: Repository<Role>,
    @InjectRepository(UserRole) private userRoleRepo: Repository<UserRole>,
    @InjectRepository(Blacklist)
    private blacklistRepo: Repository<Blacklist>,
    private jwtService: JwtService,
  ) {}

  async signup(payload: CreateUserDTO): Promise<SignupResponse> {
    if (!payload.email?.trim()) {
      throw new BadRequestException('Email is required');
    }
    if (!isValidEmail(payload.email)) {
      throw new BadRequestException('Invalid email format');
    }

    const existing = await this.userRepo.findOne({
      where: { email: payload.email },
    });
    if (existing) {
      throw new BadRequestException('User already exists');
    }

    const userRole = await this.roleRepo.findOne({ where: { name: 'USER' } });
    if (!userRole) throw new Error('Default USER role not found');

    const hash = await bcrypt.hash(payload.password, 10);

    const user = this.userRepo.create({
      ...payload,
      password: hash,
    });

    await this.userRepo.save(user);

    const userRoleEntity = this.userRoleRepo.create({
      user,
      role: userRole,
    });

    await this.userRoleRepo.save(userRoleEntity);

    return user;
  }

  async login(
    loginDTO: LoginDTO,
    req: Request,
  ): Promise<{ accessToken: string }> {
    const user = await this.userRepo.findOne({
      where: { email: loginDTO.email },
      relations: ['userRoles', 'userRoles.role'],
    });

    if (!user || user.blocked) {
      throw new UnauthorizedException('User not found or blocked');
    }

    const isMatched = await bcrypt.compare(loginDTO.password, user.password);
    if (!isMatched) throw new UnauthorizedException('Invalid password');

    const roles = user.userRoles.map((ur) => ur.role.name);
    const accessToken = await this.jwtService.signAsync(
      {
        id: user.id,
        email: user.email,
        roles,
        jti: uuidv4(),
      },
      { expiresIn: '15m' },
    );

    return { accessToken };
  }

  async forgotPassword(email: string) {
    const user = await this.userRepo.findOne({ where: { email } });
    if (!user) throw new BadRequestException('User not found');

    const resetToken = jwt.sign(
      { email },
      process.env.JWT_SECRET || 'reset-secret',
      { expiresIn: '1h' },
    );

    return { resetToken };
  }

  async resetPassword(token: string, newPassword: string): Promise<string> {
    try {
      const decoded: any = jwt.verify(
        token,
        process.env.JWT_SECRET || 'reset-secret',
      );
      const user = await this.userRepo.findOne({
        where: { email: decoded.email },
      });
      if (!user) throw new BadRequestException('User not found');

      const hashed = await bcrypt.hash(newPassword, 10);
      user.password = hashed;
      await this.userRepo.save(user);

      return 'Password has been reset successfully';
    } catch {
      throw new BadRequestException('Invalid or expired token');
    }
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDTO,
  ): Promise<string> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const isMatched = await bcrypt.compare(dto.oldPassword, user.password);
    if (!isMatched)
      throw new UnauthorizedException('Old password is incorrect');

    user.password = await bcrypt.hash(dto.newPassword, 10);
    await this.userRepo.save(user);

    return 'Password changed successfully';
  }

  async logout(userId: string, token: string) {
    if (!userId || !token) {
      throw new BadRequestException('User ID and token are required');
    }

    const decoded = this.jwtService.decode(token) as any;
    if (!decoded?.jti || !decoded?.exp) {
      throw new BadRequestException('Invalid token');
    }

    const blacklist = this.blacklistRepo.create({
      token: decoded.jti,
      expiredAt: new Date(decoded.exp * 1000),
    });

    await this.blacklistRepo.save(blacklist);

    await this.userRepo.update(userId, { refreshToken: null });

    return { message: 'Logged out successfully' };
  }

  async validateUser(payload: any) {
    const user = await this.userRepo.findOne({
      where: { id: payload.id },
      relations: [
        'userRoles',
        'userRoles.role',
        'userRoles.role.rolePermissions',
        'userRoles.role.rolePermissions.permission',
      ],
    });

    if (!user) return null;

    const roles = user.userRoles.map((ur) => ur.role.name);
    const permissions = user.userRoles.flatMap((ur) =>
      ur.role.rolePermissions.map((rp) => rp.permission.name),
    );

    return { ...user, roles, permissions };
  }
}
