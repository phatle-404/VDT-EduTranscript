import { Injectable, ExecutionContext, Inject } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  @Inject(ConfigService)
  private readonly configService: ConfigService;

  protected async shouldSkip(context: ExecutionContext): Promise<boolean> {
    const disableThrottle = this.configService.get<string>('DISABLE_THROTTLE') === 'true';
    if (disableThrottle) {
      return true;
    }
    return super.shouldSkip(context);
  }
}
