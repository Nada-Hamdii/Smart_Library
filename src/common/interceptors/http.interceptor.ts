import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import type { Request } from 'express';
import { finalize, map } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(ctx: ExecutionContext, next: CallHandler) {
    const req = ctx.switchToHttp().getRequest<Request>();
    const start = Date.now();
    return next
      .handle()
      .pipe(
        finalize(() =>
          this.logger.log(`${req.method} ${req.path} ${Date.now() - start}ms`),
        ),
      );
  }
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_ctx: ExecutionContext, next: CallHandler<unknown>) {
    return next.handle().pipe(map((data) => ({ success: true, data })));
  }
}
