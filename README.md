# Email Service - Central Email Repository

A centralized email templating service built with NestJS that provides email template rendering and sending capabilities with Redis-backed queue management.

## 🚀 Features

- **Template Management**: Centralized email template repository with validation
- **Multi-endpoint Support**: Separate endpoints for regular emails and invoice-attached emails
- **Queue Management**: Redis-backed email queue processing with BullMQ
- **Template Validation**: Runtime validation of required template variables
- **Docker Support**: Full containerization with Docker Compose
- **TypeScript**: Full type safety and IntelliSense support

## 📁 Project Structure

```
EMAIL-REPO/
├── src/
│   ├── email/
│   │   ├── email.controller.ts      # Email API endpoints
│   │   ├── email.dto.ts             # Data transfer objects
│   │   ├── email.module.ts          # Email module configuration
│   │   ├── email.processor.ts       # Queue job processors
│   │   ├── email.service.ts         # Core email service logic
│   │   ├── template.schema.ts       # Template validation schemas
│   │   ├── transport.provider.ts    # Email transport configuration
│   │   └── validationhelper.ts     # Template validation helpers
│   ├── queue/
│   │   ├── app.controller.spec.ts
│   │   ├── app.controller.ts
│   │   ├── app.module.ts
│   │   └── app.service.ts
│   ├── test/
│   └── views/
│       └── email/
│           ├── baato-api-guide/
│           ├── baato-billing/
│           ├── baato-milestone-*/
│           ├── baato-onboarding/
│           ├── baato-offer/
│           ├── baato-payment-reminder/
│           ├── baato-thanks-*/
│           ├── baato-trust/
│           ├── baato-verify/
│           ├── baato-welcome/
│           └── partials/
├── docker-compose.yml
├── Dockerfile
└── package.json
```

## 🛠 Prerequisites

- Node.js >= 20
- Yarn package manager
- Docker & Docker Compose (for containerized setup)
- Redis (handled by Docker Compose)

## 📦 Installation

### Local Development

1. **Clone the repository**

   ```bash
   git clone https://github.com/baato/baato-mailer.git
   cd email-repo
   ```

2. **Install dependencies**

   ```bash
   yarn install
   ```

3. **Environment Setup**

   ```bash
   cp .env.example .env
   # Configure your environment variables
   ```

   **Configure env variables**

   ```bash
    # Server
    PORT=3000
    NODE_ENV=development
    APP_BASE_URL=https://your-domain.com

    # Redis (for BullMQ)

    # uncomment for docker
    REDIS_HOST=redis
    REDIS_PORT=6379

    # Gmail OAuth2 (sender)
    GMAIL_USER=
    GOOGLE_CLIENT_ID=
    GOOGLE_CLIENT_SECRET=
    GOOGLE_REFRESH_TOKEN=
    SENDER_NAME=
    logoUrl=



    # BullMQ Rate Limit (per minute)
    SEND_RATE_PER_MIN=60

   ```

### Docker Development

4. **Start all services**

   ```bash
   yarn docker:up
   # or
   docker compose up --build -d
   ```

5. **View logs**
   ```bash
   docker compose logs -f app
   ```

## 🔌 API Endpoints

### 1. Send Regular Email

```
POST /api/email/send
```

**Request Body:**

```json
{
  "template": "baato-welcome",
  "to": "user@example.com",
  "subject": "Welcome to Baato!",
  "variables": {
    "firstName": "John",
    "ctaUrl": "https://app.baato.io/dashboard",
    "ctaText": "Get Started"
  }
}
```

### 2. Send Email with Invoice

```
POST /api/email/send-with-invoice
```

**Request Body:**

```json
{
  "template": "baato-billing",
  "to": "user@example.com",
  "subject": "Your Monthly Invoice",
  "variables": {
    "firstName": "John",
    "billingMonth": "January",
    "billingYear": "2025",
    "dueDate": "2025-02-15"
  },
  "invoice": "invoice.pdf"
}
```

#### Example Given in each template meta.json file for json body for given request ... feel free to check

## 📧 Available Templates

| Template Name                     | Category      | Required Variables                                                                                             | Invoice Required |
| --------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------- | ---------------- |
| `baato-welcome`                   | Onboarding    | firstName, ctaUrl, ctaText                                                                                     | ❌               |
| `baato-verify`                    | Auth          | firstName, verifyUrl                                                                                           | ❌               |
| `baato-onboarding`                | Onboarding    | firstName, brand, ctaUrl, ctaText, supportEmail, year                                                          | ❌               |
| `baato-api-guide`                 | Product       | firstName, dashboardUrl, docsUrl, webAppUrl, mobileAppUrl                                                      | ❌               |
| `baato-trust`                     | Product       | firstName, ctaUrl                                                                                              | ❌               |
| `baato-billing`                   | Billing       | firstName, billingMonth, billingYear, dueDate                                                                  | ✅               |
| `baato-payment-reminder`          | Billing       | firstName, billingMonth, billingYear, ctaUrl                                                                   | ❌               |
| `baato-thanks-report`             | Contributions | firstName, brand, pointsEarned, reportType, reportLocation, ctaUrl, ctaText, supportEmail, year                | ❌               |
| `baato-thanks-place`              | Contributions | firstName, brand, placeName, placeCategory, placeLocation, placeUrl, pointsEarned, ctaText, supportEmail, year | ❌               |
| `baato-thanks-first-contribution` | Contributions | firstName, brand, contributionType, contributionDetail, ctaUrl, ctaText, supportEmail, year                    | ❌               |
| `baato-milestone-25`              | Milestones    | firstName, brand, contributionsCount, showBadge, ctaUrl, ctaText, supportEmail, year                           | ❌               |
| `baato-milestone-50`              | Milestones    | firstName, brand, contributionsCount, ctaUrl, ctaText, supportEmail, year                                      | ❌               |
| `baato-milestone-75`              | Milestones    | firstName, brand, contributionsCount, ctaUrl, ctaText, supportEmail, year                                      | ❌               |
| `baato-milestone-100`             | Milestones    | firstName, brand, contributionsCount, ctaUrl, ctaText, supportEmail, year                                      | ❌               |
| `baato-offer`                     | Marketing     | firstName                                                                                                      | ❌               |

## 📝 Development Scripts

| Command            | Description                               |
| ------------------ | ----------------------------------------- |
| `yarn start:dev`   | Start in development mode with hot reload |
| `yarn start:debug` | Start in debug mode                       |
| `yarn start:prod`  | Start in production mode                  |
| `yarn build`       | Build the application                     |
| `yarn docker:up`   | Start Docker Compose services             |
| `yarn lint`        | Run ESLint                                |
| `yarn format`      | Format code with Prettier                 |

## 🐳 Docker Configuration

### Dockerfile

- Based on Node.js 20 Alpine
- Includes build tools for native dependencies
- Optimized layer caching
- Development-ready with volume mounts

### Docker Compose Services

- **app**: Main application container
- **redis**: Redis server for queue management

## 🔧 Adding New Templates

1. **Create template files**

   ```
   src/views/email/your-template/
   ├── body.hbs          # Email body template
   ├── meta.json         # Template metadata
   └── subject.hbs       # Email subject template
   ```

2. **Update template schema**

   ```typescript
   // src/email/template.schema.ts
   export const TEMPLATE_REQUIREMENTS: Record<string, TemplateRule> = {
     'your-template': {
       required: ['firstName', 'customField'],
       needsInvoice: false, // or true if PDF attachment required
     },
     // ... existing templates
   };
   ```

3. **Test the template**
   ```bash
   curl -X POST http://localhost:3000/api/email/send \
     -H "Content-Type: application/json" \
     -d '{
       "template": "your-template",
       "to": "test@example.com",
       "subject": "Test Subject",
       "variables": {
         "firstName": "Test",
         "customField": "value"
       }
     }'
   ```

## 🚨 Error Handling

The service includes comprehensive error handling for:

- Missing required template variables
- Invalid template names
- Email delivery failures
- Queue processing errors
- File attachment validation

## 📊 Monitoring

- Queue status monitoring via BullMQ Dashboard (if enabled)
- Application logs via Docker Compose
- Email delivery status tracking
- Template validation logging

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 🔗 Related Services

- [Baato API Documentation](https://docs.baato.io)
- [Baato Dashboard](https://app.baato.io)
- [Baato Mobile App](https://play.google.com/store/apps/details?id=io.baato.mobile)

---

For questions or support, please contact the development team or create an issue in this repository.
