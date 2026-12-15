FROM node:24

COPY . .
RUN npm ci

EXPOSE 3000
CMD npm run start -- --host
