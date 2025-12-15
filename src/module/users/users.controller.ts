import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  Request,
  Query,
  BadRequestException,
  Delete,
  Put,
  NotFoundException,
  Patch,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { ApiBearerAuth, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { GetAllUsersDto } from './dto/pagination.dto';
import { UpdateUserDTO } from './dto/update-user.dto';
import { Permissions } from 'src/decorator/permissions.decorator';
import { AssignRoleDTO } from './dto/assign-role.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { CreateUserDTO } from './dto/create-user.dto';
import { Public } from 'src/decorator/public.decorator';
import { JwtAuthGuard } from 'src/auth/passport/jwt-auth.guard';
import { User } from 'src/entity/user.entity';

@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
  constructor(private userService: UsersService) {}

  @Get('/list-all-user')
  @UseGuards(JwtAuthGuard)
  async getAllUsers(@Query() query: GetAllUsersDto): Promise<User[]> {
    const { page = '1', pageSize = '10', orderBy, role } = query;
    let orderByObj: any = undefined;
    if (orderBy) {
      const [field, sort] = orderBy.split(':');
      orderByObj = {
        [field]: sort === 'desc' ? 'DESC' : 'ASC',
      };
    }

    return this.userService.getAllUsers({
      page: Number(page),
      pageSize: Number(pageSize),
      orderBy: orderByObj,
      role,
    });
  }

  @Public()
  @Post('/create-user')
  async create(@Body() createUserDTO: CreateUserDTO) {
    return await this.userService.createUser(createUserDTO);
  }

  @Put('/update-user')
  async updateUser(
    @Query('userId') userId: string,
    @Body() updateUserDTO: UpdateUserDTO,
  ) {
    const updated = await this.userService.updateUser(userId, updateUserDTO);
    return {
      status: 'success',
      statusCode: 200,
      message: 'User updated successfully',
      data: updated,
    };
  }

  @Delete('/delete-user')
  async deleteUser(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    await this.userService.deleteUser(userId);
    return {
      status: 'success',
      statusCode: 200,
      message: `User with id ${userId} deleted successfully`,
    };
  }

  @Get('/detail-user')
  async getUserById(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    return await this.userService.getUserById(userId);
  }

  @Get('/get-user-by-email')
  async getUserByEmail(@Query('email') email: string) {
    if (!email) {
      throw new BadRequestException('Email is required');
    }
    return await this.userService.getUserByEmail(email);
  }

  @Patch('/block-user')
  async blockUser(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    const updatedUser = await this.userService.blockUser(userId);
    return {
      status: 'success',
      statusCode: 200,
      message: `User with id ${userId} is now ${updatedUser.blocked ? 'blocked' : 'unblocked'}`,
    };
  }

  @Post('/assign-role')
  async assignRole(@Body() dto: AssignRoleDTO) {
    return this.userService.assignRole(dto);
  }

  @Post('/upload-avatar')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/avatar',
        filename: (req, file, cb) => {
          if (!file || !file.originalname) {
            cb(new BadRequestException('No file uploaded'), '');
            return;
          }
          const ext = path.extname(file.originalname);
          const filename = `${Date.now()}-${file.originalname}`;
          cb(null, filename);
        },
      }),
      fileFilter: (req, file, cb) => {
        const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg'];
        if (!allowedMimeTypes.includes(file.mimetype)) {
          cb(new BadRequestException('Only image files are allowed!'), false);
        } else {
          cb(null, true);
        }
      },
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  async uploadAvatar(
    @Request() req: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const avatarUrl = `/uploads/avatar/${file.filename}`;
    return this.userService.uploadAvatar(req.user.id, avatarUrl);
  }
}
