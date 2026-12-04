# Bitácora Planta de Poder

PWA responsive para registrar y consultar trabajos de mantenimiento de motores y APU. Usa React, Vite, Firebase Authentication, Cloud Firestore y Firebase Storage.

## Puesta en marcha

1. Instalar Node.js 20 o superior.
2. Crear un proyecto en Firebase y habilitar Authentication con Email/Password, Firestore Database y Storage.
3. Copiar `.env.example` a `.env.local` y completar los valores de configuración de la aplicación web Firebase.
4. Publicar `firestore.rules` y `storage.rules` en Firebase Console (o desplegarlas con Firebase CLI).
5. Ejecutar `npm install` y `npm run dev`.

La aplicación permite crear cuentas desde la pantalla de acceso. Para un entorno real, restringí el alta de usuarios desde Firebase Authentication o reemplazá el registro abierto por invitaciones internas. La persistencia local de Firebase Authentication mantiene la sesión hasta cerrar sesión manualmente.

## Funciones

- Calendario mensual/semanal con selección de fecha y órdenes WO/CM diferenciadas.
- Registro y edición de orden, modelo, ESN/SN, fecha, turno, estado, descripción y fotos.
- Compresión JPEG en el navegador antes de cargar imágenes a Storage.
- Historial con filtros combinables, exportación CSV, impresión/guardar como PDF y copia de resumen para novedades de turno.
- PWA instalable; las operaciones y datos requieren conexión para sincronizar con Firebase.

## Modelo y seguridad

Los documentos se guardan en `users/{uid}/jobs/{jobId}` y las fotos en `users/{uid}/jobs/{jobId}/{fileName}`. Las reglas limitan lectura y escritura al usuario autenticado propietario de ese espacio. Storage acepta imágenes de menos de 10 MB. Revisá y desplegá las reglas antes de cargar información real.

La configuración del cliente Firebase no es un secreto; la protección de datos depende de Authentication, las reglas de Firestore/Storage y las restricciones de dominio/API del proyecto. No registrar información confidencial de manuales ni datos operativos restringidos.