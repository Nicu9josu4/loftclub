# Local PHP for the booking API (the live site runs PHP on host.md / Plesk).
# Built and started by `npm run api` (scripts/dev-api.mjs). Database: MariaDB (pdo_mysql, uses the built-in mysqlnd driver).
FROM php:8.2-cli-alpine
RUN docker-php-ext-install pdo_mysql \
 && echo "date.timezone=Europe/Chisinau" > /usr/local/etc/php/conf.d/tz.ini
WORKDIR /app
