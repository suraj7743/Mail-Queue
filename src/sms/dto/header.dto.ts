import { IsDefined, IsNotEmpty, IsString } from 'class-validator';
import { Expose } from 'class-transformer';

export class HeaderDTO {
  @IsString()
  @IsNotEmpty()
  @IsDefined()
  @Expose({ name: 'x-api-key' }) // required as headers are case insensitive
  apiKey: string;

  @IsString()
  @IsNotEmpty()
  @IsDefined()
  @Expose({ name: 'x-client-id' })
  clientId: string;
}
