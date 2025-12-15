import { DataSource } from 'typeorm';
import { Permission } from '../entity/permission.entity';
import { Role } from '../entity/role.entity';
import { RolePermission } from '../entity/role-permission.entity';
import { User } from '../entity/user.entity';
import * as bcrypt from 'bcrypt';
import * as fs from 'fs/promises';
import * as path from 'path';
import { UserRole } from '../entity/user-role.entity';

// 👉 Kết nối đến DataSource chính của bạn
import { AppDataSource } from '../data-source';

async function seed() {
  await AppDataSource.initialize();

  const permissionRepo = AppDataSource.getRepository(Permission);
  const roleRepo = AppDataSource.getRepository(Role);
  const rolePermissionRepo = AppDataSource.getRepository(RolePermission);
  const userRepo = AppDataSource.getRepository(User);
  const userRoleRepo = AppDataSource.getRepository(UserRole);

  // Đọc file permissions.json
  const permissionsData = await fs.readFile(
    path.join(__dirname, 'permissions.json'),
    'utf-8',
  );
  const permissions = JSON.parse(permissionsData);

  // 1. Thêm permissions
  for (const perm of permissions) {
    const exists = await permissionRepo.findOneBy({ name: perm.name });
    if (!exists) {
      await permissionRepo.save(
        permissionRepo.create({
          name: perm.name,
          description: perm.description,
        }),
      );
    }
  }
  console.log('✅ Seeded permissions');

  // 2. Tạo role ADMIN và USER
  let adminRole = await roleRepo.findOneBy({ name: 'ADMIN' });
  if (!adminRole) {
    adminRole = await roleRepo.save(
      roleRepo.create({
        name: 'ADMIN',
        description: 'Administrator with all permissions',
      }),
    );
  }

  let userRole = await roleRepo.findOneBy({ name: 'USER' });
  if (!userRole) {
    userRole = await roleRepo.save(
      roleRepo.create({
        name: 'USER',
        description: 'Default user role with no permissions',
      }),
    );
  }

  console.log('✅ Seeded roles');

  // 3. Gán tất cả permissions cho ADMIN
  const allPermissions = await permissionRepo.find();
  for (const perm of allPermissions) {
    const exists = await rolePermissionRepo.findOne({
      where: {
        role: { id: adminRole.id },
        permission: { id: perm.id },
      },
      relations: ['role', 'permission'],
    });
    if (!exists) {
      await rolePermissionRepo.save(
        rolePermissionRepo.create({
          role: adminRole,
          permission: perm,
        }),
      );
    }
  }

  console.log('✅ Linked permissions to ADMIN role');

  // 4. Tạo user ADMIN mặc định
  const adminEmail = 'admin@gmail.com';
  const adminPassword = 'admin'; // production: dùng biến môi trường

  const existingAdmin = await userRepo.findOneBy({ email: adminEmail });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const adminUser = await userRepo.save(
      userRepo.create({
        email: adminEmail,
        password: hashedPassword,
      }),
    );

    // 5. Gán role ADMIN cho user ADMIN
    await userRoleRepo.save(
      userRoleRepo.create({
        user: adminUser,
        role: adminRole,
      }),
    );

    console.log('✅ Admin user seeded:', adminEmail);
  } else {
    console.log('ℹ️ Admin user already exists.');
  }

  await AppDataSource.destroy();
}

seed().catch((error) => {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
});
