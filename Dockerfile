FROM node:24-alpine
WORKDIR /game
COPY client ./client
COPY server ./server
COPY package.json ./
USER node
CMD ["node","server/start.js","--lan"]
