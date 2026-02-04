import {
  Body,
  Controller,
  Post,
  Headers,
  Param,
  Get,
  Patch,
  NotFoundException,
  ConflictException,
  ParseIntPipe,
} from '@nestjs/common';
import { SendOtpDto, VerifyOtpDto } from '../dto/sms-otp.dto';
import { SendTextSmsDto } from '../dto/sms-text.dto';
import { SmsService } from '../sms.service';
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@Controller('sms')
export class SmsController {
  constructor(private readonly sms: SmsService) {}

  @Post('otp/send')
  @ApiOperation({ summary: 'Send OTP (single or bulk via recipients list)' })
  @ApiHeader({
    name: 'x-client-id',
    required: true,
    description: 'Client/service identifier',
  })
  @ApiHeader({
    name: 'x-api-key',
    required: true,
    description: 'Client API key',
  })
  @ApiBody({ type: SendOtpDto })
  @ApiResponse({
    status: 200,
    description: 'OTP queued successfully',
    schema: {
      example: {
        queued: true,
        batchId: 3,
        total: 2,
        results: [
          {
            to: '+9779817443641',
            messageId: '8ff5d6d8-5c0f-4c11-b0a1-4e1d7f2a3b77',
            otpRef: 'b7d07f37-1d66-4c3e-86fd-9f1e7055e1a1',
            expiresAt: '2026-02-02T12:00:00.000Z',
            testOtp: '1234',
          },
        ],
      },
    },
  })
  sendOtp(
    @Body() dto: SendOtpDto,
    @Headers('x-api-key') apiKey: string,
    @Headers('x-client-id') clientId: string,
  ) {
    const getClientId = this.sms.verifyClientId(apiKey, clientId);
    return this.sms.sendOtp(getClientId, dto);
  }

  @Post('text/send')
  @ApiOperation({ summary: 'Send OTP (single or bulk via recipients list)' })
  @ApiHeader({
    name: 'x-client-id',
    required: true,
    description: 'Client/service identifier',
  })
  @ApiHeader({
    name: 'x-api-key',
    required: true,
    description: 'Client API key',
  })
  @ApiBody({ type: SendOtpDto })
  @ApiResponse({
    status: 200,
    description: 'OTP queued successfully',
    schema: {
      example: {
        queued: true,
        batchId: 'd1c1b3a0-4f6a-4d02-9e62-8a2d9a2c4d4f',
        total: 2,
        results: [
          {
            to: '+9779817443641',
            messageId: 4,
          },
        ],
      },
    },
  })
  sendText(
    @Body() dto: SendTextSmsDto,
    @Headers('x-api-key') apiKey: string,
    @Headers('x-client-id') clientId: string,
  ) {
    const getClientId = this.sms.verifyClientId(apiKey, clientId);
    return this.sms.sendText(getClientId, dto);
  }

  @Post('otp/verify')
  @ApiOperation({ summary: 'Verify OTP using otpRef + otp' })
  @ApiHeader({ name: 'x-client-id', required: true })
  @ApiHeader({ name: 'x-api-key', required: true })
  @ApiBody({ type: VerifyOtpDto })
  @ApiResponse({
    status: 200,
    description: 'Verification result',
    schema: { example: { valid: true, reason: 'OK' } },
  })
  verifyOtp(
    @Body() dto: VerifyOtpDto,
    @Headers('x-api-key') apiKey: string,
    @Headers('x-client-id') clientId: string,
  ) {
    const cid = this.sms.verifyClientId(apiKey, clientId);
    return this.sms.verifyOtp(cid, dto);
  }

  @Get('failed')
  async failed() {
    return await this.sms.getFailedJobsOfQueue();
  }
  @Get('status')
  async status() {
    return await this.sms.getStatusCountsOfQueue();
  }

  @Get(':messageId')
  @ApiOperation({ summary: 'get single sms status ' })
  @ApiHeader({ name: 'x-client-id', required: true })
  @ApiHeader({ name: 'x-api-key', required: true })
  @ApiResponse({
    status: 200,
    description: 'Single sms status ',
    schema: {
      example: {
        found: true,
        messageId: 29,
        batchId: null,
        to: '+9779817443641',
        kind: 'TEXT',
        purpose: 'MAINTENANCE_NOTICE',
        template: 'DEFAULT',
        status: 'SENT',
        createdAt: '2026-02-02T10:56:16.914Z',
        queuedAt: '2026-02-02T10:56:16.893Z',
        sentAt: '2026-02-02T10:56:16.948Z',
        failedAt: null,
        errorMessage: null,
      },
    },
  })
  getMessage(
    @Param('messageId', ParseIntPipe) messageId: number,
    @Headers('x-api-key') apiKey: string,
    @Headers('x-client-id') clientId: string,
  ) {
    const cid = this.sms.verifyClientId(apiKey, clientId);
    return this.sms.getMessageStatus(cid, messageId);
  }

  @ApiOperation({ summary: 'get batch status' })
  @ApiHeader({ name: 'x-client-id', required: true })
  @ApiHeader({ name: 'x-api-key', required: true })
  @ApiResponse({
    status: 200,
    description: 'Bulk batch status ',
    schema: {
      example: {
        found: true,
        batchId: 2,
        total: 2,
        done: 2,
        status: 'COMPLETED',
        purpose: 'MAINTENANCE_NOTICE',
        template: 'DEFAULT',
        createdAt: '2026-02-02T10:57:24.198Z',
        counts: {
          QUEUED: 0,
          SENDING: 0,
          SENT: 2,
          FAILED: 0,
        },
      },
    },
  })
  @Get('batches/:batchId')
  getBatch(
    @Param('batchId') batchId: number,
    @Headers('x-api-key') apiKey: string,
    @Headers('x-client-id') clientId: string,
  ) {
    const cid = this.sms.verifyClientId(apiKey, clientId);
    return this.sms.getBatchStatus(cid, batchId);
  }

  @Patch('/:messageId/success')
  @ApiOperation({ summary: 'Update MessageId status success' })
  @ApiHeader({ name: 'x-client-id', required: true })
  @ApiHeader({ name: 'x-api-key', required: true })
  async updateMessageSuccessStatus(
    @Param('messageId', ParseIntPipe) messageId: number,
    @Headers('x-api-key') apiKey: string,
    @Headers('x-client-id') clientId: string,
  ) {
    const cid = this.sms.verifyClientId(apiKey, clientId);
    return this.sms.markMessageSuccess(cid, messageId).then((r) => {
      if (!r.found) throw new NotFoundException('Message not found');

      if ((r as any).ignored) return r;

      if ((r as any).updated === false) {
        throw new ConflictException({
          message: 'Message is not in SENT status',
          currentStatus: (r as any).status,
          reason: (r as any).reason,
        });
      }

      return r;
    });
  }

  @Patch('/:batchId/success')
  @ApiOperation({ summary: 'Update MessageId status success' })
  @ApiHeader({ name: 'x-client-id', required: true })
  @ApiHeader({ name: 'x-api-key', required: true })
  updateBatchSuccessStatus(
    @Param('messageId') messageId: number,
    @Headers('x-api-key') apiKey: string,
    @Headers('x-client-id') clientId: string,
  ) {
    const cid = this.sms.verifyClientId(apiKey, clientId);
    return this.sms.markBatchSuccess(cid, messageId);
  }
}
