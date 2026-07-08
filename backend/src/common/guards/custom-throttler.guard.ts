import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Nếu biến môi trường DISABLE_THROTTLE được set là true, bypass toàn bộ rate limiting
    const disableThrottle = process.env.DISABLE_THROTTLE === 'true';
    if (disableThrottle) {
      return true;
    }
    return super.canActivate(context);
  }
}
