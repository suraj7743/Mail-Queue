import { Body, Controller, Post, Headers, Header, Get } from '@nestjs/common';
import { SendOtpDto, VerifyOtpDto } from '../dto/sms-otp.dto';
import { SendTextSmsDto } from '../dto/sms-text.dto';
import { SmsService } from '../sms.service';
import { string } from 'joi';

@Controller('sms')
export class SmsController {
  constructor(private readonly sms: SmsService) {}

  @Post('otp/send')
  sendOtp(
    @Body() dto: SendOtpDto,
    @Headers('x-api-key') apiKey: string,
    @Headers('x-client-id') clientId: string,
  ) {
    const getClientId = this.sms.verifyClientId(apiKey, clientId);
    return this.sms.sendOtp(getClientId, dto);
  }

  @Get('failed')
  async failed() {
    return await this.sms.getFailedJobs();
  }

  @Get('status')
  async status() {
    return await this.sms.getStatusCount();
  }
}
