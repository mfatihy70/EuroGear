# one Dockerfile for both frontends, compose passes VARIANT=classical or microfrontend
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
ARG VARIANT
ENV VARIANT=$VARIANT
RUN node $VARIANT/build.mjs
CMD node $VARIANT/server.mjs
