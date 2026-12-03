# HTTPS con Let's Encrypt — `orienta.uagrm.sebaces.fyi`

Guía para desplegar el borde Nginx con TLS en el subdominio:

```text
https://orienta.uagrm.sebaces.fyi
```

La configuración activa está en [`default.conf`](default.conf). El contenedor
`orienta-uagrm-nginx` monta:

- `nginx/default.conf` → `/etc/nginx/conf.d/default.conf:ro`
- `nginx/certbot-www` → `/var/www/certbot:ro` (retos ACME)
- `/etc/letsencrypt` del host → `/etc/letsencrypt:ro` (certificados)
- `media_data` → `/var/www/media:ro` (media)

El compose de producción publica `HTTP_PORT` (80) y `HTTPS_PORT` (443).

---

## 1. Requisitos previos

1. **DNS:** crea un registro `A` para `orienta.uagrm.sebaces.fyi` apuntando a la
   IP pública del servidor. Si usas IPv6, agrega también el `AAAA`.
   En la VM documentada en [`docs/azure-vm-orienta-uagrm.md`](../docs/azure-vm-orienta-uagrm.md)
   la IP pública es `52.141.90.74`; verifícala antes de usarla.
   Si el DNS está en Cloudflare, déjalo en **DNS only** (nube gris) durante la
   emisión; después puedes activar el proxy con SSL **Full (strict)**.
2. **Puertos abiertos** en firewall/Security Group: `80/tcp` y `443/tcp`
   (y `22/tcp` para SSH).
3. **Certbot instalado en el host:**

   ```bash
   sudo apt update
   sudo apt install certbot -y
   ```

4. Verifica que el DNS ya resuelve antes de pedir el certificado:

   ```bash
   dig +short orienta.uagrm.sebaces.fyi
   ```

---

## 2. Emitir el certificado por primera vez

La emisión inicial con `standalone` necesita el puerto 80 libre. Detén solo el
borde (puedes dejar el resto de servicios levantados):

```bash
cd /ruta/a/orienta-uagrm

docker compose -f docker-compose.prod.yml stop nginx

sudo certbot certonly --standalone \
  -d orienta.uagrm.sebaces.fyi \
  --agree-tos \
  -m tu-correo@ejemplo.com
```

Los archivos quedan en:

```text
/etc/letsencrypt/live/orienta.uagrm.sebaces.fyi/fullchain.pem
/etc/letsencrypt/live/orienta.uagrm.sebaces.fyi/privkey.pem
```

El compose monta el directorio del host indicado por `LETSENCRYPT_DIR`
(por defecto `/etc/letsencrypt`). Si tus certificados están en otra ruta,
ajusta esa variable en `.env`; dentro del contenedor Nginx los espera siempre
en `/etc/letsencrypt/live/orienta.uagrm.sebaces.fyi/`.

Comprueba que existen:

```bash
sudo ls -l /etc/letsencrypt/live/orienta.uagrm.sebaces.fyi/
```

---

## 3. Levantar el despliegue con HTTPS

Ajusta el `.env` de la raíz (ya trae los valores del dominio, verifica tu IP/correo):

```env
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,backend,orienta.uagrm.sebaces.fyi
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,https://orienta.uagrm.sebaces.fyi
CSRF_TRUSTED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,https://orienta.uagrm.sebaces.fyi
HTTP_PORT=80
HTTPS_PORT=443
```

Levanta todo:

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f nginx
```

Comprueba:

```bash
curl -I http://orienta.uagrm.sebaces.fyi
# HTTP/1.1 301 Moved Permanently -> https://orienta.uagrm.sebaces.fyi/

curl -I https://orienta.uagrm.sebaces.fyi
openssl s_client -connect orienta.uagrm.sebaces.fyi:443 \
  -servername orienta.uagrm.sebaces.fyi </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -dates
```

---

## 4. Renovación automática

Let's Encrypt emite certificados de 90 días. La primera emisión con `standalone`
guarda ese método; para renovar sin cortar el servicio, cambia una vez a
`webroot` (Nginx ya sirve `/.well-known/acme-challenge/` desde
`./nginx/certbot-www`):

```bash
cd /ruta/a/orienta-uagrm

sudo certbot certonly --webroot \
  -w "$(pwd)/nginx/certbot-www" \
  -d orienta.uagrm.sebaces.fyi \
  --force-renewal
```

Comprueba la renovación simulada:

```bash
sudo certbot renew --dry-run
```

Instala un deploy hook para recargar Nginx después de renovar:

```bash
sudo tee /etc/letsencrypt/renewal-hooks/deploy/orienta-uagrm-nginx.sh >/dev/null <<'EOF'
#!/bin/sh
cd /ruta/a/orienta-uagrm
docker compose -f docker-compose.prod.yml exec -T nginx nginx -s reload
EOF
sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/orienta-uagrm-nginx.sh
```

El temporizador de Certbot del sistema (`certbot.timer`) ejecuta
`certbot renew` dos veces al día. Verifica:

```bash
systemctl list-timers | grep certbot
sudo certbot renew --dry-run
```

---

## 5. WebSocket y cookies en HTTPS

El mismo dominio atiende `wss://orienta.uagrm.sebaces.fyi/ws/posiciones/`.
Nginx reenvía `Upgrade`/`Connection` y `X-Forwarded-Proto: https`; Django usa
`SECURE_PROXY_SSL_HEADER`. Con `DJANGO_DEBUG=False`, las cookies de sesión y
CSRF se marcan `Secure`, por lo que el login y el WebSocket deben probarse
siempre por HTTPS.

Si ves errores de host/CSRF:

- `DJANGO_ALLOWED_HOSTS` debe contener exactamente `orienta.uagrm.sebaces.fyi`.
- `CSRF_TRUSTED_ORIGINS` debe incluir `https://orienta.uagrm.sebaces.fyi`.
- No mezcles `http://` en el frontend: la app usa `/api` y `/ws` relativos, así
  que hereda el esquema de la página.

---

## 6. Solución de problemas

| Síntoma | Causa probable |
| --- | --- |
| `nginx: [emerg] cannot load certificate` | El host no tiene `/etc/letsencrypt` o el certificado no se emitió; revisa el montaje y la ruta del dominio. |
| `502 Bad Gateway` en HTTPS | Backend/frontend no están healthy; revisa `docker compose ps` y logs. |
| Redirección infinita | El `.env` tiene `DJANGO_DEBUG=True` o un proxy externo reenvía `X-Forwarded-Proto: http`; usa `False` y `https`. |
| WebSocket no conecta | `ALLOWED_HOSTS` no incluye el dominio, el proxy no reenvía `Upgrade`, o la página no está en HTTPS. |
| Error de certificado al renovar | El DNS cambió o el puerto 80 está ocupado; `standalone` necesita el 80 libre. |

Para verificar el certificado y la cadena:

```bash
openssl s_client -connect orienta.uagrm.sebaces.fyi:443 \
  -servername orienta.uagrm.sebaces.fyi -showcerts </dev/null
```
