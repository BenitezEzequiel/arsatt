# Bitácora Planta de Poder

PWA responsive para registrar y consultar trabajos de mantenimiento de motores y APU. Usa React, Vite, Firebase Authentication, Cloud Firestore y Firebase Storage.

## Puesta en marcha

1. Instalar Node.js 20 o superior.
2. Crear un proyecto en Firebase y habilitar Authentication con Email/Password, Firestore Database y Storage.
3. Copiar `.env.example` a `.env.local` y completar los valores de configuración de la aplicación web Firebase.
4. Publicar `firestore.rules` y `storage.rules` en Firebase Console (o desplegarlas con Firebase CLI).
5. Ejecutar `npm install` y `npm run dev`.

La aplicación permite crear cuentas desde la pantalla de acceso. Para un entorno real, restringí el alta de usuarios desde Firebase Authentication o reemplazá el registro abierto por invitaciones internas. La persistencia local de Firebase Authentication mantiene la sesión hasta cerrar sesión manualmente.

## Publicación en GitHub Pages

El workflow de `.github/workflows/pages.yml` construye y publica la app en cada push a `main`. En GitHub, habilitá **Settings → Pages → Build and deployment → Source: GitHub Actions**. Para habilitar Firebase en la web publicada, agregá estas variables en **Settings → Secrets and variables → Actions → Variables**: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET` y `VITE_FIREBASE_APP_ID`. El ID de proyecto y sender ID ya están configurados en el workflow.

La URL de Pages para este repositorio es `https://benitezequiel.github.io/arsatt/` una vez que termine correctamente el workflow.

## Publicación en Firebase Hosting

El proyecto está asociado a Firebase `arsa-1fa11`. Con Node.js 20 o superior instalado, ejecutá desde la raíz:

```powershell
npm install
npx firebase login
npm run deploy
```

`npm run deploy` compila la app en `dist` y la publica en Firebase Hosting. La primera vez, Firebase puede pedir habilitar Hosting en la consola. La URL se muestra al terminar el deploy (normalmente `https://arsa-1fa11.web.app`). Para compilar con login Firebase, completá también `.env.local` con la configuración de la app web descrita en `.env.example`.

## Funciones

- Calendario mensual/semanal con selección de fecha y órdenes WO/CM diferenciadas.
- Registro y edición de orden, modelo, ESN/SN, fecha, turno, estado, descripción y fotos.
- Compresión JPEG en el navegador antes de cargar imágenes a Storage.
- Historial con filtros combinables, exportación CSV, impresión/guardar como PDF y copia de resumen para novedades de turno.
- PWA instalable; las operaciones y datos requieren conexión para sincronizar con Firebase.

## Modelo y seguridad

Los documentos se guardan en `users/{uid}/jobs/{jobId}` y las fotos en `users/{uid}/jobs/{jobId}/{fileName}`. Las reglas limitan lectura y escritura al usuario autenticado propietario de ese espacio. Storage acepta imágenes de menos de 10 MB. Revisá y desplegá las reglas antes de cargar información real.

La configuración del cliente Firebase no es un secreto; la protección de datos depende de Authentication, las reglas de Firestore/Storage y las restricciones de dominio/API del proyecto. No registrar información confidencial de manuales ni datos operativos restringidos.