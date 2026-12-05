# Surtido

> Copia pública de portafolio, de solo lectura. El desarrollo y el historial original se conservan en el repositorio privado. Esta copia comienza con un historial limpio y no incluye la configuración personal.

Aplicación multiusuario para planificar compras y comidas: inventario, recetas con costo por porción,
surtido semanal/quincenal/mensual, listas de compra, presupuesto, historial y recomendaciones diarias.
Cada cuenta mantiene sus datos completamente separados.

Ver [SETUP.md](./SETUP.md) para configurar PostgreSQL, sesiones, migraciones y despliegue.

## Desarrollo

```bash
npm install
npm run db:migrate
npm run dev
```

La aplicación queda disponible en `http://localhost:3000`. Las nuevas cuentas se crean desde `/registro`. Esta copia no contiene una base de datos ni cuentas preconfiguradas.

## Catálogo inicial

```bash
npm run db:seed
```

El seed actualiza únicamente la cuenta indicada por `SEED_USERNAME` (por defecto `admin`). Las cuentas
que se registran desde la interfaz reciben una copia privada de los ingredientes y recetas de la cuenta
marcada como fuente del catálogo. No se copian inventario, favoritos, planes, compras ni historial.

Para borrar los datos de uso de una sola cuenta sin tocar su catálogo:

```bash
npm run db:reset-usage -- admin
```

Los costos de referencia se normalizan desde precios publicados por
[Géant Parque Roosevelt](https://www.geant.com.uy/) y guardan producto, presentación, enlace y fecha de consulta.

## Stack

Next.js (App Router) · Prisma + PostgreSQL · Tailwind CSS · bcrypt · sesiones cifradas con `iron-session`.
## Contacto privado de Open Food Facts

El contacto técnico se lee de `OPENFOODFACTS_CONTACT_EMAIL`, una variable de entorno exclusiva del servidor. El correo real no está en el código ni en el historial de esta copia. Configuralo en `.env.local` (ignorado por Git) o en las variables privadas del hosting; `.env.example` solo muestra el nombre de la variable, sin su valor. No usar el prefijo `NEXT_PUBLIC_`. Si no se configura, la app se identifica con la URL pública de este repositorio.

El repositorio se ofrece para consulta y evaluación técnica. No incluye una licencia de código abierto; las dependencias conservan sus propias licencias.
