FROM php:8.4-apache
COPY public/ /var/www/html/
COPY lib/ /var/www/lib/
COPY content/ /var/www/content/
RUN chown -R www-data:www-data /var/www/content
VOLUME ["/var/www/content"]
