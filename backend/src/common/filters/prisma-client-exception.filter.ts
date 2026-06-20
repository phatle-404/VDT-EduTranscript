import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { Prisma } from '@prisma/client';

function getMetaValue(value: unknown): string {
  if (value === null || value === undefined) {
    return 'unknown';
  }
  if (Array.isArray(value)) {
    return value.map((v) => getMetaValue(v)).join(', ');
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return '[Object]';
    }
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }
  return 'unknown';
}

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaClientExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaClientExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

    switch (exception.code) {
      case 'P2000': {
        status = HttpStatus.BAD_REQUEST;
        const target = getMetaValue(exception.meta?.target);
        message = `Input value is too long for target column: ${target}`;
        break;
      }
      case 'P2002': {
        status = HttpStatus.CONFLICT;
        const target = getMetaValue(exception.meta?.target);
        message = `Unique constraint failed: Duplicate entry for ${target}`;
        break;
      }
      case 'P2003': {
        status = HttpStatus.CONFLICT;
        const fieldName = getMetaValue(exception.meta?.field_name);
        message = `Foreign key constraint failed: Invalid reference for ${fieldName}`;
        break;
      }
      case 'P2025': {
        status = HttpStatus.NOT_FOUND;
        message =
          (exception.meta?.cause as string) ||
          exception.message ||
          'Record not found';
        break;
      }
      default:
        break;
    }

    this.logger.error(
      `Prisma Error [${exception.code}]: ${exception.message}`,
      exception.stack,
    );

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
      errorCode: exception.code,
    });
  }
}
