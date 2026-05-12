import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { MembershipService } from './membership.service';

@Injectable()
export class ExpiryTask implements OnModuleInit {
  private readonly log = new Logger(ExpiryTask.name);

  constructor(private readonly memberships: MembershipService) {}

  onModuleInit(): void {
    const intervalMs = 60_000;
    setInterval(() => {
      void this.memberships
        .expireDue()
        .then((n) => {
          if (n > 0) {
            this.log.log(`Expired ${n} membership(s) by time`);
          }
        })
        .catch((e) => this.log.error(e));
    }, intervalMs);
  }
}
