# Adsk

Planificador ligero de campañas publicitarias y constructor de enlaces **UTM** conectado a `mailpro-backend`.

## Qué incluye
- Generación automática de enlaces con `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` y `fuente` (compatible con `GET /landing` de `mailpro-backend`).
- Cálculo en vivo de clics estimados, leads proyectados y CPL.
- Persistencia local en `localStorage` y exportación a CSV.
- Cero dependencias: abre [index.html](index.html) directamente en el navegador o sírvelo con `python3 -m http.server 8081`.
