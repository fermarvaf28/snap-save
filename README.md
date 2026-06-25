# Snap Save

Aplicación web para descargar videos de YouTube, TikTok, Facebook, Instagram y X
pegando solo el enlace. El archivo se entrega directamente al descargador del
navegador (computadora o teléfono).

La interfaz es estática (HTML/CSS/JS) y un servidor en Python usa
[`yt-dlp`](https://github.com/yt-dlp/yt-dlp) para extraer y descargar el medio
real. `ffmpeg` se obtiene de forma portátil vía `static-ffmpeg` (no requiere
instalación del sistema).

## Estructura

```
index.html     Interfaz
styles.css     Estilos
app.js         Lógica del cliente (detección de plataforma, descarga)
server.py      Servidor: sirve la interfaz y expone POST /api/download
requirements.txt
```

## Requisitos

- Python 3.9 o superior

## Ejecutar en local

```bash
pip3 install -r requirements.txt
python3 server.py
```

Abre `http://localhost:5500`.

La primera ejecución descarga los binarios de ffmpeg automáticamente.

## Variables de entorno

| Variable | Por defecto | Descripción                         |
|----------|-------------|-------------------------------------|
| `PORT`   | `5500`      | Puerto de escucha                   |
| `HOST`   | `0.0.0.0`   | Interfaz de red donde se publica    |

## Despliegue en un VPS

```bash
git clone <URL-del-repo>
cd Descargador
pip3 install -r requirements.txt
PORT=8080 python3 server.py
```

Recomendado para producción:

- Correr detrás de un reverse proxy (Nginx/Caddy) con HTTPS.
- Mantenerlo vivo con `systemd`, `pm2` o `supervisor`.

Ejemplo de servicio `systemd`:

```ini
[Unit]
Description=Snap Save
After=network.target

[Service]
WorkingDirectory=/ruta/al/Descargador
ExecStart=/usr/bin/python3 server.py
Environment=PORT=8080
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

## API

`POST /api/download`

```json
{
  "url": "https://www.youtube.com/watch?v=...",
  "format": "video",      // "video" | "audio"
  "quality": "1080p"      // 4k | 1080p | 720p | 480p | 360p
}
```

Respuesta: el archivo binario con `Content-Disposition: attachment`.
En caso de error, JSON `{ "error": "..." }`.

## Nota legal

Descargar contenido puede infringir los términos de servicio de cada
plataforma o derechos de autor. Úsalo solo con contenido propio o que tengas
permiso de descargar.
