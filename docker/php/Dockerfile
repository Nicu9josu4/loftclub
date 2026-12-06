# Local PHP for the booking API (the live site runs PHP on host.md / Plesk).
# Built and started by the "loftclub-api" entry in .claude/launch.json.
FROM php:8.2-cli-alpine
RUN apk add --no-cache postgresql-dev \
 && docker-php-ext-install pdo_pgsql \
 && echo "date.timezone=Europe/Chisinau" > /usr/local/etc/php/conf.d/tz.ini
WORKDIR /app
