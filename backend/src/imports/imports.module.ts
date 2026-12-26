import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { AliorHarParser } from './alior/alior-har.parser.js';
import { BANK_HAR_PARSERS, type BankHarParser } from './bank-har-parser.js';
import { ImportsController } from './imports.controller.js';
import { ImportsService } from './imports.service.js';

// A new bank is one class more in this list.
const PARSERS = [AliorHarParser];

@Module({
  imports: [AccountsModule],
  controllers: [ImportsController],
  providers: [
    ...PARSERS,
    {
      provide: BANK_HAR_PARSERS,
      inject: PARSERS,
      useFactory: (...parsers: BankHarParser[]) => parsers,
    },
    ImportsService,
  ],
})
export class ImportsModule {}
