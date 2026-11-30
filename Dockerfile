FROM nginx:alpine

COPY index.html /usr/share/nginx/html/
COPY js/ /usr/share/nginx/html/js/
COPY imagens/ /usr/share/nginx/html/imagens/

EXPOSE 80
