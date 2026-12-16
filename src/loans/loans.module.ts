import { MailModule } from '../mail/mail.module';
import { Module } from '@nestjs/common';
import { LoansService } from './loans.service';
import { LoansController } from './loans.controller';

import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesGuard } from '../common/roles';
import { Loan } from './entities/loan.entity';
@Module({
  imports: [MailModule, TypeOrmModule.forFeature([Loan])],
  controllers: [LoansController],
  providers: [LoansService, RolesGuard],
})
export class LoansModule {}
