import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import { join } from 'path';
import * as hbs from 'hbs';
import nodemailer, { Transporter } from 'nodemailer';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class EmailService {
  private readonly transport: Transporter;
  private viewsRoot = join(__dirname, '..', '..', 'views');
  private templatesInitDone = false;

  constructor(
    @InjectQueue('email_queue') private readonly queue: Queue,
    private config: ConfigService,
  ) {
    //oauth2 transport
    this.transport = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: this.config.get<string>('GMAIL_USER')!,
        clientId: this.config.get<string>('GOOGLE_CLIENT_ID')!,
        clientSecret: this.config.get<string>('GOOGLE_CLIENT_SECRET')!,
        refreshToken: this.config.get<string>('GOOGLE_REFRESH_TOKEN')!,
      },
    });
  }
  private async initTemplatesOnce() {
    if (this.templatesInitDone) return;
    const partialsDir = join(this.viewsRoot, 'partials');
    try {
      await fs.access(partialsDir);
      hbs.registerPartials(partialsDir);
    } catch {}
    hbs.registerHelper('default', (v: any, d: any) =>
      v == null || v === '' ? d : v,
    );
    this.templatesInitDone = true;

    // debug:
    console.log(
      '[hbs] partials (worker):',
      Object.keys((hbs as any).handlebars.partials),
    );
  }

  private async compileFile(filePath: string, data: Record<string, any>) {
    const src = await fs.readFile(filePath, 'utf8');
    const tpl = hbs.handlebars.compile(src);
    return tpl(data);
  }

  /** Render subject.hbs + body.hbs from views/email/<template>/ */
  async renderTemplate(template: string, data: Record<string, any>) {
    const base = join(this.viewsRoot, 'email', template);
    const subject = await this.compileFile(join(base, 'subject.hbs'), data);
    const html = await this.compileFile(join(base, 'body.hbs'), data);
    return { subject, html };
  }

  // enqueue (producer)
  async queueEmail(
    recipientName: string,
    recipientEmail: string,
    templateName: string,
    variables: any,
  ) {
    await this.queue.add(
      'send_email',
      { recipientName, recipientEmail, templateName, variables },
      { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
    );
    return { queued: true };
  }

  //actual sender (called by the worker)
  async send(
    recipientName: string,
    recipientEmail: string,
    templateName: string,
    variables: any,
  ) {
    const base = this.config.get('APP_BASE_URL');
    const ctx = {
      // auto-map firstName if not provided
      firstName: variables?.firstName ?? recipientName,
      // app-wide defaults
      appName: variables?.appName ?? this.config.get('SENDER_NAME') ?? 'Mailer',
      year: variables?.year ?? new Date().getFullYear(),
      // keep all user-provided vars too,
      brand: 'Baato Maps',
      //use after hosted in the cloud
      //   logoUrl: `${base}/public/images/baato-banner.png`,
      logoUrl:
        process.env.logoUrl ||
        `https://res.cloudinary.com/dlwhrkkfi/image/upload/v1756823600/baato-banner_t9lzvs.png`,
      ...variables,
    };

    const { subject, html } = await this.renderTemplate(templateName, ctx);
    const attachments: any[] = [];
    if (variables.invoiceBuffer) {
      const invoiceContent = Buffer.isBuffer(variables.invoiceBuffer)
        ? variables.invoiceBuffer
        : Buffer.from(variables.invoiceBuffer.data || variables.invoiceBuffer);

      attachments.push({
        filename: variables.invoiceName || 'Invoice.pdf',
        content: invoiceContent,
        contentType: 'application/pdf',
      });
    }
    await this.transport.sendMail({
      from: `"${this.config.get('SENDER_NAME')}" <${this.config.get('GMAIL_USER')}>`,
      to: `${recipientName} <${recipientEmail}>`,
      subject,
      html,
      attachments, // <-- file gets attached here
    });
  }
}
