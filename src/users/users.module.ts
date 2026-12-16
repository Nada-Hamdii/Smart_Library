import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Profile } from './entities/profile.entity';
@Module({ imports: [TypeOrmModule.forFeature([User, Profile])] })
export class UsersModule {}
