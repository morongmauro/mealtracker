# Relojes y anillos · cómo activarlos

La app ya sabe conectar **Google Health (Fitbit, Pixel, Apple Watch y Samsung), Oura, Whoop y Polar** (Configuración → Relojes y anillos). Cada marca
pide que tengas una «app de desarrollador» propia. Mientras no haya
ninguna lista, la fila «Relojes y anillos» no sale en la app.

## Paso 1 · La base (una sola vez)
Supabase del CRM → SQL Editor → pega `entrenamientoecm/carga/migracion-relojes.sql` → Run.
Al final debe decir **«relojes listos»**.

## Paso 2 · Por cada marca que quieras activar
1. Crea la app de desarrollador:
   - Google Health: console.cloud.google.com → proyecto nuevo → activar «Google Health API» → pantalla de
     consentimiento (externa, publicada) → credenciales → ID de cliente OAuth tipo «Aplicación web»
   - Oura: cloud.ouraring.com/oauth/applications
   - Whoop: developer.whoop.com
   - Polar: admin.polaraccesslink.com
2. Donde pida **Redirect URL / Callback URL**, pon exactamente:
   `https://<tu dominio de la app>/api/relojes`
3. Copia el **Client ID** y el **Client Secret** a Vercel (proyecto de la app → Settings → Environment
   Variables) con estos nombres:
   - `GOOGLE_HEALTH_CLIENT_ID` y `GOOGLE_HEALTH_CLIENT_SECRET`
   - `OURA_CLIENT_ID` y `OURA_CLIENT_SECRET`
   - `WHOOP_CLIENT_ID` y `WHOOP_CLIENT_SECRET`
   - `POLAR_CLIENT_ID` y `POLAR_CLIENT_SECRET`
4. Opcional pero recomendado: `RELOJES_SECRET` con cualquier texto largo inventado (firma las conexiones).
5. Redeploy. La marca pasa de «Pronto» a «Conectar».

## Qué trae cada reloj (un renglón por día)
Pasos, minutos de sueño, pulso en reposo, calorías activas, HRV y recuperación (lo que cada marca
comparta). Se actualiza al abrir el Dash, como mucho cada 3 horas.

## Fitbit cambió
Google apagó la API de Fitbit en noviembre de 2026 y la reemplazó por **Google Health**. La app ya usa la nueva.

## Apple Watch y Samsung
Van por la misma conexión de Google. La persona instala la app gratis **Google Health**, acepta que lea Apple
Salud (iPhone) o Samsung Health por Health Connect (Android), y toca «Conectar». No hace falta publicar
nada en la App Store. Falta comprobarlo con un reloj real de cada uno.

## Garmin
Solo da acceso después de aprobar una solicitud de negocio (Garmin Connect Developer Program). Cuando la
aprueben, se agrega igual que las demás.
