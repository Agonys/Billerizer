// The part of the HAR format that the import reads. Everything else, such as
// headers and cookies, is left untouched.
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class HarContent {
  /** Missing when the browser exported without response bodies. */
  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsString()
  encoding?: string | null;
}

export class HarRequest {
  @IsString()
  method: string;

  @IsString()
  url: string;
}

export class HarResponse {
  @IsOptional()
  @IsInt()
  status?: number;

  @IsObject()
  @ValidateNested()
  @Type(() => HarContent)
  content: HarContent;
}

export class HarEntry {
  @IsObject()
  @ValidateNested()
  @Type(() => HarRequest)
  request: HarRequest;

  @IsObject()
  @ValidateNested()
  @Type(() => HarResponse)
  response: HarResponse;
}

export class HarLog {
  @IsArray()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => HarEntry)
  entries: HarEntry[];
}

export class Har {
  @IsObject()
  @ValidateNested()
  @Type(() => HarLog)
  log: HarLog;
}

/** The body of a response as text. */
export function responseText({ text, encoding }: HarContent): string {
  if (!text) return '';
  return encoding === 'base64'
    ? Buffer.from(text, 'base64').toString('utf8')
    : text;
}
