import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { EmailService } from './email.service';

@Processor('email_queue', {
  concurrency: 2, // parallel sends
  limiter: { max: 60, duration: 60_000 }, // rate limit (e.g., Gmail-safe)
})
export class EmailProcessor extends WorkerHost {
  constructor(private readonly email: EmailService) {
    super();
  }

  async process(job: Job) {
    const { recipientName, recipientEmail, templateName, variables } = job.data;
    await this.email.send(
      recipientName,
      recipientEmail,
      templateName,
      variables,
    );
  }
}
