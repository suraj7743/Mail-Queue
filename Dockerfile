# Use Node 20 (meets ">=20" engine requirement)
FROM node:20-alpine

WORKDIR /usr/src/app

# (Optional but helpful for native deps)
RUN apk add --no-cache python3 make g++

# Layer caching: install deps first
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

# Now copy the rest
COPY . .

EXPOSE 3000
CMD ["yarn", "start:dev"]
