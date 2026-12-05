# Setup — Surtido

Pasos para desarrollo local y despliegue con PostgreSQL.

## 1. Base de datos

Crear una base PostgreSQL (por ejemplo en Neon) y obtener dos conexiones:

- `DATABASE_URL`: conexión pooled para la aplicación.
- `DIRECT_URL`: conexión directa para migraciones.

## 2. Variables de entorno

Configurar `.env` con ambas conexiones y una clave de sesión de al menos 32 caracteres:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```dotenv
DATABASE_URL="..."
DIRECT_URL="..."
SESSION_SECRET="..."
```

`APP_PASSWORD_HASH` se mantiene para migrar la cuenta personal anterior. Se genera con:

```bash
npm run hash-password -- "tu-contraseña-actual"
```

La migración multiusuario asigna todos los datos existentes al usuario `admin`. En su primer acceso,
`admin` usa la contraseña de `APP_PASSWORD_HASH`; después el hash queda guardado en la tabla `User`.
Las cuentas registradas desde la interfaz guardan su propio hash bcrypt y no dependen de esa variable.

## 3. Migraciones

```bash
npm install
npm run db:migrate
```

Esto crea o actualiza las tablas y conserva los datos existentes. No usar `prisma db push` en producción.

## 4. Desarrollo local

```bash
npm run dev
```

Abrir `http://localhost:3000`:

- Cuenta existente: usuario `admin` y la contraseña anterior.
- Cuenta nueva: usar **Crear cuenta** en `/login`.

Cada registro recibe una copia privada del catálogo inicial. Inventario, básicos, favoritos, planes,
listas, compras, comidas y delivery comienzan vacíos.

## 5. Catálogo y mantenimiento

El seed solo modifica una cuenta. Usa `admin` por defecto o `SEED_USERNAME`:

```bash
npm run db:seed
```

El reinicio de datos también exige una cuenta concreta y nunca afecta a las demás:

```bash
npm run db:reset-usage -- admin
```

Prisma Studio sigue disponible con `npm run db:studio`.

## 6. Producción

Configurar en el hosting `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, `APP_PASSWORD_HASH` durante la
migración del usuario anterior y `TZ=America/Montevideo`. Aplicar `npm run db:migrate` antes de servir
una versión que use el nuevo esquema y luego ejecutar `npm run build`.

`middleware.ts` valida la sesión cifrada sin consultar PostgreSQL. Los servicios vuelven a validar el
`userId` en cada lectura y escritura para impedir acceso cruzado por URL o identificador.