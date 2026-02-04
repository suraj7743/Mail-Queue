# Baato Mailer!

Internal SMS service built with NestJS. Provides OTP and TEXT messaging, rate limiting, Redis-backed queueing with BullMQ, and Postgres persistence via Prisma.

## Features

- OTP and TEXT send APIs (single and bulk)
- Redis-backed queue processing (BullMQ)
- OTP verification with TTL, retry limits, and lockout
- Postgres persistence (messages and batches) For logs
- Client auth via `x-client-id` + `x-api-key`
- Docker-ready dev and prod setup

## Prerequisites

- Node.js >= 20
- Yarn
- Docker + Docker Compose (optional)
- PostgreSQL + Redis (local or Docker)

## 🛠️ Configuration and Setup

Follow these simple steps to get the project running locally using **Docker** and **Docker Compose**.

### 1. Clone the Repository

First, clone the repository to your local machine using git:

````bash
git clone ..
cd baato-mailer```
````

### 2. Set the .env file

```bash
cp env.example .env
```

### 3. Run the Service

```bash
Development :  docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
Production :   docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

### 4. To add the service config so it could access the sms service

- ##### Add that Service name in the env file (words case matters .)
- ##### SMS_CLIENT_ID=VRS,BAATO [ add here followed by the comma- same need to be provided on making client x-api-key ]

### 5. Run the script file bash into the running serivce docker container ..

```bash
docker exec -it baato-mailer-app-dev bash
node gen-sms-api-key.js
- Enter the same client name u defined in the env field before
- will Generate the x-api-key [provide for the service using smsservice ]
```

The API key is derived from `SMS_MASTER_SECRET` and the `clientId`. Only client IDs listed in `SMS_CLIENT_ID` are accepted.

## SMS API

Base path: `/sms`

### Send OTP (single or bulk)

```

POST /sms/otp/send

```

Headers:

```

x-client-id: VRS

x-api-key: <api-key>

```

Body:

#### Here purpose and template field matter

- should be one of following enum

```
'USER_REGISTRATION',
'LOGIN',
'PASSWORD_RESET',
'TRANSACTION_CONFIRMATION',
'ACCOUNT_UPDATE',
'NEW_DEVICE_RECOGNITION',
'DELIVERY_VERIFICATION',
'OTHERS',
'DEFAULT'

SIMILARLY FOR THE OTP TEMPLATE
'USER_REGISTRATION',
'LOGIN',
'PASSWORD_RESET',
'TRANSACTION_CONFIRMATION',
'ACCOUNT_UPDATE',
'NEW_DEVICE_RECOGNITION',
'DELIVERY_VERIFICATION',
'OTHERS',
'DEFAULT',

Similarly for the sms purpose and template
'SYSTEM_ALERT',
'MAINTENANCE_NOTICE',
'ORDER_UPDATE',
'PROMOTIONAL',
'GENERAL',

 FOR SmsTextTemplate
'SYSTEM_ALERT',
'MAINTENANCE_NOTICE',
'ORDER_UPDATE',
'PROMOTIONAL',
'DEFAULT',

```

-

```json
{
  "purpose": "LOGIN",
  "template": "DEFAULT",
  "otp": { "length": 4, "ttlSeconds": 300 },
  "test": false,
  "recipients": [{ "to": "+97798********" }, { "to": "+97798********" }]
}
```

## Here test parameter matters .

- Making test params- False will actual send the opt code to the receipents phone no .
- Making test params - True will send the otp code in response skipping actual sending [But do save data in db log ]
  Response (bulk):

```json
{
"queued":  true,
"batchId":  3,
"total":  2,
"results":  [
{
"to":  "+97798********",
"messageId":  10,
"otpRef":  "b7d07f37-1d66-4c3e-86fd-9f1e7055e1a1",
"expiresAt":  "2026-02-02T12:00:00.000Z"
}
]
}

//for single response test false
{
"queued":  true,
"to":  "+97798********",
"messageId":  4,
"otpRef":  "739fa9ee-f43c-48dd-82fa-64488d1d2594",
"expiresAt":  "2026-02-04T05:22:48.802Z"
}
```

### Verify OTP

```

POST /sms/otp/verify

```

Body:

```json
{
  "otpRef": "b7d07f37-1d66-4c3e-86fd-9f1e7055e1a1",
  "otp": "1234"
}
```

Response:

```json
{ "valid": true, "reason": "OK" }
```

### Send TEXT (single or bulk)

```
POST /sms/text/send
```

Body:

```json
{
  "purpose": "MAINTENANCE_NOTICE",
  "template": "DEFAULT",
  "text": "System maintenance tonight.",
  "recipients": [{ "to": "+9779817443641" }]
}
```

### Get Message Status

```
GET /sms/:messageId
```

Response:

```json
{
  "found": true,
  "messageId": 29,
  "batchId": null,
  "to": "+9779817443641",
  "kind": "TEXT",
  "purpose": "MAINTENANCE_NOTICE",
  "template": "DEFAULT",
  "status": "SUCCESS",
  "createdAt": "2026-02-02T10:56:16.914Z",
  "queuedAt": "2026-02-02T10:56:16.893Z",
  "sentAt": "2026-02-02T10:56:16.948Z",
  "failedAt": null,
  "errorMessage": null
}
```

### Get Batch Status

```
GET /sms/batches/:batchId
```

Response:

```json
{
  "found": true,
  "batchId": 2,
  "total": 2,
  "done": 2,
  "status": "COMPLETED",
  "purpose": "MAINTENANCE_NOTICE",
  "template": "DEFAULT",
  "createdAt": "2026-02-02T10:57:24.198Z",
  "counts": {
    "QUEUED": 0,
    "SENDING": 0,
    "SENT": 0,
    "SUCCESS": 2,
    "FAILED": 0
  }
}
```

### Success Callbacks

Used when your downstream provider reports a success delivery event.

```
PATCH /sms/messages/:messageId/success
PATCH /sms/batches/:batchId/success
```

Notes:

- Only the owning `x-client-id` can update the message.
- OTP messages are ignored (no success update needed).
- TEXT messages are marked `SUCCESS`.

### Queue Debug Helpers

```
GET /sms/failed
GET /sms/status

```
