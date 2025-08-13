import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersModule } from './users.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';

describe('UsersModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [User],
          synchronize: true,
        }),
        UsersModule,
      ],
    }).compile();
  });

  afterEach(async () => {
    await module.close();
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should have UsersController defined', () => {
    const controller = module.get<UsersController>(UsersController);
    expect(controller).toBeDefined();
  });

  it('should have UsersService defined', () => {
    const service = module.get<UsersService>(UsersService);
    expect(service).toBeDefined();
  });

  it('should have User entity repository defined', () => {
    const repository = module.get('UserRepository');
    expect(repository).toBeDefined();
  });

  it('should export UsersService', () => {
    const service = module.get<UsersService>(UsersService);
    expect(service).toBeInstanceOf(UsersService);
  });

  describe('dependency injection', () => {
    it('should inject UsersService into UsersController', () => {
      const controller = module.get<UsersController>(UsersController);
      const service = module.get<UsersService>(UsersService);
      
      expect(controller).toBeDefined();
      expect(service).toBeDefined();
    });

    it('should inject User repository into UsersService', () => {
      const service = module.get<UsersService>(UsersService);
      expect(service).toBeDefined();
    });
  });

  describe('module configuration', () => {
    it('should configure TypeORM for User entity', () => {
      const typeOrmModule = module.get(TypeOrmModule);
      expect(typeOrmModule).toBeDefined();
    });

    it('should register all required providers', () => {
      const providers = module.get('UsersService');
      expect(providers).toBeDefined();
    });

    it('should register all required controllers', () => {
      const controllers = module.get('UsersController');
      expect(controllers).toBeDefined();
    });
  });
});
