import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
  Render,
  UseInterceptors,
  BadRequestException,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import { EmailService } from './email.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { SendEmailDto } from './email.dto';
import {
  isEmail,
  parseVariables,
  validateTemplatePayload,
} from './validationhelper';

@Controller('email')
export class EmailController {
  constructor(
    private email: EmailService,
    @InjectQueue('email_queue') private q: Queue,
  ) {}

  // Preview in browser: http://localhost:3000/api/email/preview/global-welcome
  @Get('preview/:template')
  async preview(@Param('template') template: string, @Res() res: Response) {
    // demo data; adjust as needed
    const data = {
      firstName: 'World',
      appName: 'Baato Maps ',
      ctaUrl: 'https://baato.io/',
      supportEmail: 'support@baato.io',
      year: new Date().getFullYear(),
    };

    return res.render(`email/${template}/body`, data);
  }
  // Send one
  @Post('send')
  async send(@Body() dto: SendEmailDto) {
    return this.email.queueEmail(
      dto.recipientName,
      dto.recipientEmail,
      dto.templateName,
      dto.variables ?? {},
    );
  }
  @Post('send-with-invoice')
  @UseInterceptors(
    FileInterceptor('invoice', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
      fileFilter: (_req, file, cb) => {
        if (
          file.mimetype === 'application/pdf' ||
          file.originalname.toLowerCase().endsWith('.pdf')
        ) {
          return cb(null, true);
        }
        return cb(new Error('Only PDF invoices are allowed'), false);
      },
    }),
  )
  async sendWithInvoice(
    @UploadedFile() invoice: Express.Multer.File,
    @Body() body: any,
  ) {
    // normalize basic fields
    const recipientName = String(body?.recipientName ?? '').trim();
    const recipientEmail = String(body?.recipientEmail ?? '')
      .trim()
      .toLowerCase();
    const templateName = String(body?.templateName ?? '').trim();

    if (!recipientName || !recipientEmail || !templateName) {
      throw new BadRequestException(
        'recipientName, recipientEmail, and templateName are required form fields',
      );
    }
    if (!isEmail(recipientEmail)) {
      throw new BadRequestException(
        'recipientEmail must be a valid email address',
      );
    }

    // variables: accept object or JSON string
    const vars = parseVariables(body?.variables);

    // template-specific validation (and invoice requirement)
    validateTemplatePayload(templateName, vars, !!invoice);

    // enqueue; include the PDF if present
    return this.email.queueEmail(recipientName, recipientEmail, templateName, {
      ...vars,
      ...(invoice
        ? {
            invoiceBuffer: invoice.buffer, // or use base64 approach if you prefer
            invoiceName: invoice.originalname,
            invoiceMime: invoice.mimetype,
          }
        : {}),
    });
  }

  @Get('status')
  async status() {
    const counts = await this.q.getJobCounts();
    return counts; // { waiting, active, completed, failed, delayed, ... }
  }

  @Get('failed')
  async failed() {
    const jobs = await this.q.getJobs(['failed'], 0, 10);
    return jobs.map((j) => ({
      id: j.id,
      name: j.name,
      failedReason: j.failedReason,
      stacktrace: j.stacktrace,
      data: j.data,
      timestamp: j.timestamp,
    }));
  }
  @Get('failed-latest')
  async failedLatest() {
    const jobs = await this.q.getJobs(['failed'], 0, 1);
    //need only latest failed job
    const latestFailedJob = jobs[0];
    return {
      id: latestFailedJob.id,
      name: latestFailedJob.name,
      failedReason: latestFailedJob.failedReason,
      stacktrace: latestFailedJob.stacktrace,
    };
  }
}
