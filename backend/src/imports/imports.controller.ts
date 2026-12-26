import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { PageQuery } from '../common/pagination.dto.js';
import { ImportDto, ImportPageResponse, ImportResponse } from './import.dto.js';
import { ImportsService, type UploadedHar } from './imports.service.js';

// A browser export of a whole session, images and scripts included.
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

// No destination or storage is set, so the file stays in memory.
const upload = FileInterceptor('file', {
  limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 2, fieldSize: 100 },
  // Without this, non-ASCII file names arrive garbled.
  defParamCharset: 'utf8',
});

@Controller('imports')
export class ImportsController {
  constructor(private readonly imports: ImportsService) {}

  /** Imports a HAR file that was saved from a bank's website. */
  @Post()
  @UseInterceptors(upload)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        accountId: { type: 'string', format: 'uuid' },
        currentBalance: { type: 'string', example: '1234.56' },
      },
    },
  })
  create(
    @CurrentUserId() userId: string,
    @UploadedFile() file: UploadedHar | undefined,
    @Body() dto: ImportDto,
  ): Promise<ImportResponse> {
    if (!file) throw new BadRequestException('Send the HAR file as "file"');
    return this.imports.create(userId, file, dto);
  }

  @Get()
  findPage(
    @CurrentUserId() userId: string,
    @Query() query: PageQuery,
  ): Promise<ImportPageResponse> {
    return this.imports.findPage(userId, query);
  }

  /** Undoes an import: removes it and the transactions that it added. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.imports.remove(userId, id);
  }
}
