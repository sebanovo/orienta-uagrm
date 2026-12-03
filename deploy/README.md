# Despliegue en Azure — Orienta UAGRM

## Estado actual

| Recurso | Valor |
| --- | --- |
| Suscripción | Azure for Students |
| Grupo de recursos | `rg-orienta-uagrm` |
| Región | `spaincentral` |
| VM | `vm-orienta-uagrm` |
| Tamaño | `Standard_B2ats_v2` (2 vCPU, 1 GiB + 2 GiB swap) |
| SO | Ubuntu 24.04 LTS |
| IP pública | `68.221.131.106` |
| Dominio | `https://orienta.uagrm.sebaces.fyi` |
| DNS | Registro `A` → `68.221.131.106` |
| TLS | Let's Encrypt, vence el **2027-03-03** |
| Docker | Docker Engine 29 + Compose v5 |
| Imágenes | `sebastiandevjs/orienta-uagrm-backend:prod-20261203` y `...-frontend:prod-20261203` |

## Acceso SSH

La llave privada está en:

```text
deploy/ssh/orienta_uagrm_prod_ed25519_v2
```

Comando:

```powershell
ssh -i "C:\Users\HP\Desktop\orienta-uagrm\deploy\ssh\orienta_uagrm_prod_ed25519_v2" azureuser@68.221.131.106
```

Credenciales del panel y de PostgreSQL: `deploy/CREDENTIALS.txt` (no se versiona).

## Archivos en la VM

```text
/opt/orienta/
├── .env                     # variables de producción (chmod 600)
├── docker-compose.prod.yml
├── enable-https.sh          # emisión TLS inicial (ya ejecutado)
└── nginx/
    ├── default.http.conf    # bootstrap HTTP (ya no se usa)
    ├── default.conf         # HTTPS activo
    └── certbot-www/         # retos ACME para renovación
```

## HTTPS y renovación

El dominio ya resuelve y HTTPS está activo:

```text
https://orienta.uagrm.sebaces.fyi
```

- Certificado de Let's Encrypt (`fullchain.pem`), vence el **2027-03-03**.
- Renovación configurada por **webroot** (`/opt/orienta/nginx/certbot-www`).
- `certbot renew --dry-run` verificado correctamente.
- Hook de renovación: `/etc/letsencrypt/renewal-hooks/deploy/orienta-uagrm-reload.sh`.
- HTTP redirige a HTTPS (301); solo `/.well-known/acme-challenge/` queda en HTTP.

Para renovar manualmente:

```bash
sudo certbot renew
cd /opt/orienta
docker compose -f docker-compose.prod.yml exec -T nginx nginx -s reload
```

La guía completa de Certbot está en [`../nginx/HTTPS.md`](../nginx/HTTPS.md).

## Operación

```bash
cd /opt/orienta
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f backend
docker compose -f docker-compose.prod.yml restart backend
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --no-build
```

## Verificación

```bash
curl -I https://orienta.uagrm.sebaces.fyi/
curl https://orienta.uagrm.sebaces.fyi/api/health/
curl https://orienta.uagrm.sebaces.fyi/api/mapa/
```

No se publican PostgreSQL ni Redis al host; solo 22, 80 y 443.
