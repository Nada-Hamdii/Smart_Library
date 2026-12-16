import {
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
  Patch,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles, RolesGuard } from '../common/roles';
import { UserRole } from '../users/entities/user.entity';
import { CreateLoanDto } from './dto/create-loan.dto';
import { LoansService } from './loans.service';

type StudentRequest = { user: { id: string } };

@ApiTags('Loans')
@Controller('loans')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.STUDENT)
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @Post()
  borrow(@Req() req: StudentRequest, @Body() dto: CreateLoanDto) {
    return this.loansService.borrow(req.user.id, dto.bookId);
  }

  @Patch(':id/return')
  returnLoan(
    @Req() req: StudentRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.loansService.returnLoan(req.user.id, id);
  }
}
