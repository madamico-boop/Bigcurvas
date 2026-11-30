# Bigcurvas

Sistema web para la gestión de inventario, ventas, clientes y reportes de **Bigcurvas**.

El proyecto centraliza el control de productos, variantes, stock por sucursal y ventas, reduciendo la dependencia de registros manuales y permitiendo descontar stock automáticamente al registrar una venta.

---

## Estado actual del proyecto

El sistema se encuentra funcional en entorno local y cuenta con autenticación, roles, inventario, productos, clientes, ventas, historial y reportes.

### Funcionalidades implementadas

- Inicio de sesión con sesiones de usuario.
- Contraseñas protegidas con bcrypt.
- Roles de **Administrador** y **Vendedora**.
- Dashboard diferenciado según el rol.
- Inventario por sucursal con buscador y filtros por sucursal y estado.
- Estados visuales para stock disponible, stock bajo y sin stock.
- Sucursales actuales:
  - Rancagua
  - Bodega
- Productos organizados por categorías.
- Buscador y filtros de productos por categoría y estado.
- Variantes por talla y color.
- Consulta de variantes existentes con stock de Rancagua y Bodega.
- Edición de variantes existentes, incluyendo talla, color, SKU y stock por sucursal.
- SKU opcional por variante.
- Stock actual y stock mínimo por sucursal.
- Estados de inventario:
  - Disponible
  - Stock bajo
  - Sin stock
- Registro de ventas con múltiples productos.
- Buscador de clientes por nombre o RUT durante la venta.
- Buscador de productos con sugerencias y stock disponible.
- Carrito con controles para aumentar, disminuir o quitar productos.
- Validación de stock disponible antes de confirmar una venta.
- Una misma venta utiliza una única sucursal.
- Selección de canal de venta: Local u Online.
- Selección de estado de pago: Pagado o Pendiente.
- Métodos de pago: Efectivo, Transferencia y Tarjeta.
- Cambio de ventas pendientes a pagadas, respetando permisos por usuario.
- Descuentos por prenda en porcentaje o monto.
- Notas/observaciones opcionales por venta.
- Anulación de ventas por administrador con devolución automática de stock.
- Historial de movimientos de stock para ventas, anulaciones y ajustes manuales.
- Fotografías de productos almacenadas en la base de datos.
- Descuento automático de stock al confirmar una venta.
- Cliente opcional en una venta.
- Historial de ventas con filtros por fecha, sucursal, cliente, canal y estado de pago.
- Búsqueda de ventas por número de venta o cliente.
- Resumen de cantidad de ventas y total vendido según los filtros.
- Detalle de venta con productos, variantes, cantidades, subtotales y total.
- Gestión de clientes con buscador, filtro por estado y validación de RUT/correo.
- Activación y desactivación de productos y clientes.
- Administración de usuarios:
  - Crear cuentas.
  - Editar nombre, correo y rol.
  - Activar o desactivar cuentas.
  - Cambiar contraseñas.
- Protección para mantener al menos un administrador activo.
- Reportes con filtros por:
  - Fecha.
  - Sucursal.
  - Categoría.
  - Usuario que registró la venta.
- Filtros rápidos de reportes:
  - Hoy.
  - Últimos 7 días.
  - Este mes.
  - Todo.
- Reporte de stock crítico.
- Indicadores de ventas.
- Gráficos con Chart.js.
- Exportación de reportes a PDF y Excel.
- Sesiones que validan en base de datos si el usuario sigue activo y conserva sus permisos.
- Cierre de sesión.
- Interfaz responsive con diseño unificado.

---

## Permisos por rol

| Funcionalidad | Administrador | Vendedora |
| --- | :---: | :---: |
| Dashboard | Completo | Personalizado |
| Registrar ventas | ✅ | ✅ |
| Ver inventario | ✅ | ✅ |
| Editar stock | ✅ | ❌ |
| Ver productos | ✅ | ✅ |
| Crear / editar productos | ✅ | ❌ |
| Crear variantes | ✅ | ❌ |
| Activar / desactivar productos | ✅ | ❌ |
| Ver clientes | ✅ | ✅ |
| Crear clientes | ✅ | ✅ |
| Editar clientes | ✅ | ✅ |
| Activar / desactivar clientes | ✅ | ❌ |
| Ver historial de ventas | ✅ | ✅ |
| Generar reportes | ✅ | ✅ |
| Ver reportes de todos los usuarios | ✅ | ❌ |
| Exportar PDF / Excel | ✅ | ✅ |
| Administrar usuarios | ✅ | ❌ |
| Cambiar contraseñas de usuarios | ✅ | ❌ |

---

## Tecnologías utilizadas

### Frontend
- HTML5
- CSS3
- JavaScript
- Chart.js
- SheetJS
- jsPDF
- jsPDF AutoTable

### Backend
- Node.js
- Express.js
- express-session
- bcryptjs

### Base de datos
- PostgreSQL
- pg

### Herramientas
- Git
- GitHub
- Postman
- Visual Studio Code
- pgAdmin 4

---

## Estructura principal

```text
Bigcurvas/
├── backend/
│   ├── config/
│   │   └── db.js
│   └── server.js
│
├── database/
│   ├── schema.sql
│   ├── datos_iniciales.sql
│   ├── datos_demo_video.sql
│   └── migracion_subtotales_descuentos.sql
│
├── frontend/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── clientes.js
│   │   ├── dashboard.js
│   │   ├── historial.js
│   │   ├── inventario.js
│   │   ├── login.js
│   │   ├── productos.js
│   │   ├── reportes.js
│   │   ├── sesion.js
│   │   ├── usuarios.js
│   │   └── ventas.js
│   ├── clientes.html
│   ├── dashboard.html
│   ├── historial.html
│   ├── index.html
│   ├── inventario.html
│   ├── productos.html
│   ├── reportes.html
│   ├── usuarios.html
│   └── ventas.html
│
├── scripts/
│   └── verificar-sintaxis.js
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── PRUEBAS.md
└── README.md
```

> El archivo `.env` no se almacena en GitHub.

---

# Cómo ejecutar el proyecto

## 1. Requisitos

Tener instalado:

- Node.js
- npm
- Git
- PostgreSQL
- pgAdmin 4 o una herramienta equivalente

Puedes comprobar las instalaciones con:

```powershell
node -v
npm -v
git --version
psql --version
```

---

## 2. Clonar el repositorio

```powershell
git clone https://github.com/madamico-boop/Bigcurvas.git
cd Bigcurvas
```

---

## 3. Instalar dependencias

Desde la raíz del proyecto:

```powershell
npm install
```

---

## 4. Crear la base de datos

Crear una base de datos PostgreSQL para el proyecto.

Ejemplo:

```sql
CREATE DATABASE bigcurvas_db;
```

Luego ejecutar, en este orden:

1. `database/schema.sql`
2. `database/datos_iniciales.sql`

El primer archivo crea todas las tablas, relaciones e índices que usa el sistema. Se puede ejecutar más de una vez sin problema.

El segundo agrega datos iniciales de prueba, incluyendo:

- Sucursales Rancagua y Bodega.
- 5 categorías.
- 17 productos con 36 variantes (tallas XL, 2XL y 3XL).
- Stock inicial, con algunos casos bajo el mínimo y sin stock para probar las alertas.

`datos_iniciales.sql` debe ejecutarse una sola vez, sobre la base recién creada. Ambos archivos corren dentro de una transacción: si algo falla, no se aplica nada a medias.

---

## 5. Crear el archivo .env

En la raíz del proyecto crear:

```text
.env
```

Ejemplo de configuración:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bigcurvas_db
DB_USER=postgres
DB_PASSWORD=TU_PASSWORD_POSTGRES

SESSION_SECRET=CAMBIA_ESTA_CLAVE_POR_UNA_CLAVE_SEGURA
```

Los valores deben coincidir con la configuración local de PostgreSQL.

---

## 6. Crear el primer usuario administrador

Los datos iniciales no incluyen contraseñas de usuarios.

Primero genera un hash bcrypt desde la raíz del proyecto:

```powershell
node -e "const bcrypt=require('bcryptjs'); bcrypt.hash('TU_PASSWORD',10).then(console.log)"
```

Copia el hash generado y crea el usuario en PostgreSQL:

```sql
INSERT INTO usuarios (
    nombre,
    correo,
    password_hash,
    rol,
    activo
)
VALUES (
    'Administrador',
    'admin@bigcurvas.cl',
    'PEGA_AQUI_EL_HASH_GENERADO',
    'administrador',
    TRUE
);
```

Para crear una cuenta de vendedora se utiliza el mismo procedimiento, cambiando el rol por:

```text
vendedora
```

---

## 7. Iniciar el servidor

Desde la raíz del proyecto:

```powershell
npm start
```

También se puede ejecutar directamente con:

```powershell
node backend/server.js
```

Si todo está configurado correctamente debería aparecer:

```text
Servidor ejecutándose en http://localhost:3000
```

---

## 8. Abrir el sistema

Abrir en el navegador:

```text
http://localhost:3000
```

Inicia sesión con uno de los usuarios creados en la base de datos.

---

# Base de datos

El sistema utiliza las siguientes tablas principales:

- usuarios
- clientes
- categorias
- productos
- variantes
- sucursales
- inventario
- ventas
- detalle_venta
- producto_imagenes
- movimientos_stock

Las ventas se almacenan junto con sus detalles y el stock se descuenta dentro de la misma operación para mantener la consistencia de los datos.

## Base de datos demo para presentación o video

El repositorio incluye el archivo:

```text
database/datos_demo_video.sql
```

Este script permite preparar rápidamente un escenario completo de demostración para mostrar el funcionamiento de CurvaStock.

### Qué conserva

El script **no elimina los usuarios existentes**. Se mantienen:

- cuentas de usuario;
- contraseñas;
- roles;
- estado activo/inactivo de los usuarios.

Por esta razón, antes de ejecutar el script debe existir al menos un usuario activo en la base de datos.

### Qué reemplaza

El script reinicia y vuelve a cargar los principales datos de negocio:

- sucursales;
- categorías;
- productos;
- variantes;
- inventario;
- clientes;
- ventas;
- detalle de ventas;
- movimientos de stock;
- imágenes de productos asociadas a los datos anteriores.

### Datos incluidos

El escenario demo contiene datos ficticios preparados para que los módulos del sistema tengan información visible durante una presentación:

- Rancagua y Bodega;
- 13 productos;
- 41 variantes;
- 12 clientes activos;
- 16 ventas;
- ventas Local y Online;
- estados Pagado y Pendiente;
- métodos de pago Efectivo, Transferencia y Tarjeta;
- descuentos por porcentaje y monto;
- ventas con varios productos;
- observaciones;
- una venta anulada con reposición de stock;
- movimientos de stock;
- casos de stock bajo y sin stock.

Las fechas de las ventas se calculan de forma relativa a la fecha actual. De esta forma, los filtros **Hoy**, **Últimos 7 días**, **Este mes** y **Todo** mantienen información útil para la demostración.

### Cómo cargar los datos demo

Primero asegúrate de estar ubicado en la carpeta raíz del proyecto, donde se encuentran `backend`, `frontend`, `database` y `package.json`.

Comprueba que el archivo exista:

```powershell
dir database
```

Luego actualiza la estructura de la base de datos:

```powershell
psql -U postgres -d bigcurvas_db -f database/schema.sql
```

Después carga el escenario demo:

```powershell
psql -U postgres -d bigcurvas_db -f database/datos_demo_video.sql
```

El script puede ejecutarse nuevamente si se desea restaurar el escenario de demostración desde cero.

> **Importante:** `datos_demo_video.sql` reemplaza productos, clientes, inventario, ventas y otros datos de negocio existentes. No debe ejecutarse sobre una base cuyos datos se necesiten conservar sin realizar antes un respaldo.

### Resultado esperado

Al finalizar, el script muestra un resumen similar a:

```text
productos | variantes | clientes_activos | ventas | ventas_anuladas | pendientes
    13    |    41     |        12        |   16   |        1        |     2
```

### Problemas comunes

Si aparece un error indicando que no existe `database/datos_demo_video.sql`, comprueba:

```powershell
dir database
```

Si el archivo no aparece, probablemente se está utilizando una copia antigua del proyecto o la terminal no está ubicada en la carpeta raíz.

Para obtener la versión correcta desde GitHub, utiliza la rama `main` y descarga el proyecto mediante **Code → Download ZIP**, o actualiza una copia clonada con:

```powershell
git switch main
git pull
```

Si `psql` no se reconoce como comando, PostgreSQL puede estar instalado sin que su carpeta `bin` esté agregada al PATH de Windows. En ese caso se puede ejecutar el comando desde SQL Shell (psql) o utilizar la ruta completa al ejecutable.

---

# Pruebas

# Pruebas

El repositorio incluye `PRUEBAS.md` con una lista de comprobación funcional y de permisos para Administrador y Vendedora.

También se puede ejecutar una verificación automática de sintaxis con:

```powershell
npm test
```

---

# Pendientes y mejoras futuras

El sistema ya cubre el flujo principal de inventario, productos, clientes, ventas, historial, usuarios y reportes. Entre las mejoras que todavía se pueden incorporar se encuentran:

- Pruebas automatizadas de integración con una base de datos de prueba.
- Endurecimiento adicional para un despliegue público, por ejemplo protección CSRF y almacenamiento persistente de sesiones.
- Preparación para despliegue en un entorno de producción.
- Integración con WooCommerce para sincronizar ventas y stock del canal online.

---

## Integración con WooCommerce

La integración con WooCommerce se considera una etapa futura.

El objetivo es sincronizar el sistema con el canal de venta online para evitar diferencias entre el stock disponible en la web y el inventario administrado por Bigcurvas.

Actualmente **WooCommerce todavía no está integrado**.

---

## Proyecto académico

Proyecto desarrollado como parte del proyecto de título para mejorar la gestión de inventario y ventas de Bigcurvas.
