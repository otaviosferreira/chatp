FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
WORKDIR /srv/chatp-scanner

RUN apt-get update \
  && apt-get install -y --no-install-recommends clamav clamav-daemon ca-certificates util-linux passwd login \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /var/lib/clamav /run/clamav \
  && chown -R clamav:clamav /var/lib/clamav /run/clamav \
  && usermod -a -G clamav node

COPY clamd.conf /etc/clamav/clamd.conf
COPY package.json ./package.json
RUN npm install --omit=dev --ignore-scripts

COPY server.js ./server.js
COPY start.sh ./start.sh
RUN chmod 0755 ./start.sh \
  && chown -R node:node /srv/chatp-scanner

EXPOSE 10000
STOPSIGNAL SIGTERM
CMD ["./start.sh"]
