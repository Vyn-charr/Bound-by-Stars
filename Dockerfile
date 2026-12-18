FROM node:24-alpine
WORKDIR /game
ADD media-a.tar.gz ./
ADD media-b.tar.gz ./
ADD core.tar.gz ./
USER node
EXPOSE 10000
CMD ["node","server/start.js","--render"]
