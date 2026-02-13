# Vet Inventory Backend

Backend para inventario de productos veterinarios usando Node.js, Express, Prisma y MySQL.

## Requisitos
- Node.js 18+
- MySQL 8+ o MariaDB 10.4+

## Configuracion
1. Copia el archivo de entorno y actualiza tus credenciales:
   - `.env.example` -> `.env`
2. Instala dependencias:
   - `npm install`
3. Genera el cliente de Prisma:
   - `npm run prisma:generate`
4. Crea la base de datos y aplica migraciones:
   - `npm run prisma:migrate`

## Paso a paso rapido
1. Crea la base de datos `vet_inventory` en tu servidor MySQL/MariaDB.
2. Verifica el archivo `.env` con tu `DATABASE_URL`.
3. Instala dependencias y genera cliente Prisma.
4. Ejecuta migraciones.
5. Inicia el servidor.
6. Prueba endpoints con Postman o `curl`.

```zsh
npm install
npm run prisma:generate
npm run prisma:migrate
npm run start
```

## Ejecutar
- `npm run start`

## Estructura del proyecto
```
.
├─ index.js
├─ package.json
├─ prisma/
│  └─ schema.prisma
├─ scripts/
│  └─ healthcheck.js
└─ src/
   ├─ app.js
   ├─ controllers/
   ├─ db/
   │  └─ prisma.js
   └─ routes/
```

## Endpoints
- `GET /health`
- `GET /products`
- `GET /products/:id`
- `POST /products`
- `PUT /products/:id`
- `DELETE /products/:id`
- `GET /categories`
- `GET /categories/:id`
- `POST /categories`
- `PUT /categories/:id`
- `DELETE /categories/:id`
- `GET /movements`
- `GET /movements/:id`
- `POST /movements`
- `GET /entry-invoices`
- `GET /entry-invoices/:id`
- `POST /entry-invoices`

## Ejemplo de payload
```json
{
  "name": "Vacuna Antirrabica",
  "sku": "VAC-AR-001",
  "description": "Vacuna para caninos y felinos",
  "species": "canino, felino",
  "batch": "L2026-01",
  "expiryDate": "2027-01-15",
  "price": 25.5,
  "stock": 120,
  "categoryId": 1
}
```

## Ejemplo de categoria
```json
{
  "name": "Vacunas",
  "description": "Biologicos y vacunas"
}
```

## Ejemplo de movimiento de inventario
```json
{
  "productId": 1,
  "type": "EXIT",
  "quantity": 2,
  "note": "Venta mostrador",
  "reference": "SAL-0001"
}
```

## Ejemplo de factura de entrada
```json
{
  "number": "FAC-ENT-1001",
  "supplierName": "Proveedor Vet S.A.",
  "invoiceDate": "2026-02-09",
  "note": "Ingreso por compra",
  "items": [
    {
      "productId": 1,
      "quantity": 20,
      "unitPrice": 18.5
    },
    {
      "productId": 2,
      "quantity": 10,
      "unitPrice": 12
    }
  ]
}
```

## Postman
Se incluye una coleccion para pruebas: `vet-inventory.postman_collection.json`.

Pasos:
1. Importa el archivo en Postman.
2. Define la variable `baseUrl` con `http://localhost:3000`.
3. Ejecuta las requests en orden (categorias -> productos -> facturas -> salidas).

## Healthcheck local
- `npm run healthcheck`
