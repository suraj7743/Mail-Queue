import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import qs from 'qs';

@Injectable()
export class SparrowSmsService {
  constructor(private readonly config: ConfigService) {}

  async sendSms(args: { toE164: string; message: string }) {
    const apiUrl = this.config.get<string>('SMS_API_URL');
    const token = this.config.get<string>('SMS_API_TOKEN');
    const from = this.config.get<string>('SMS_FROM_IDENTIFIER');

    if (!apiUrl || !token || !from) {
      throw new Error('Sparrow SMS env vars missing');
    }

    const to = args.toE164.replace(/^\+/, '');

    const data = {
      token,
      from,
      to,
      text: args.message,
    };

    const res = await axios.post(apiUrl, qs.stringify(data), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 10_000,
    });

    return res.data;
  }
}
