# Modelo relacional MySQL — Bahía Fix

## Objetivo
Definir el diseño de la base de datos MySQL para reemplazar el almacenamiento en memoria del prototipo y preparar la implementación con Sequelize, autenticación JWT y autorización por roles.

## Fuentes revisadas
- `src/data/mock-data.js`.
- Rutas actuales de `clientes`, `equipos`, `turnos` y `reparaciones`.

El diseño conserva los atributos y las reglas relevantes observadas en esas fuentes. Los elementos de autenticación y el portal de clientes se incorporan por los requisitos de la entrega final.

## Archivos
- `modelo-relacional.dbml`: modelo editable para generar/revisar el DER.
- `modelo-relacional.sql`: DDL inicial para MySQL 8+.

## Tablas

- **roles:** Admin, Operator, Technician y Cliente.
- **usuarios:** credenciales, rol, estado de la cuenta y verificación de email.
- **clientes:** nombre, apellido, teléfono, email y localidad.
- **equipos:** equipo asociado a un cliente, tipo, marca, modelo, número de serie, estado y garantía.
- **turnos:** cliente, equipo, fecha, hora, motivo, procedencia y estado.
- **reparaciones:** cliente, equipo, fecha de ingreso, motivo, estado, garantía, observaciones y mano de obra.
- **reparacion_repuestos:** detalle de los repuestos utilizados en cada reparación, con descripción, cantidad y precio unitario.

## Roles y relación con clientes

Se mantienen los tres roles actuales y se agrega Cliente:

- **Admin:** administración completa del sistema.
- **Operator:** atención y gestión operativa de clientes, equipos y turnos.
- **Technician:** consulta y gestión técnica de reparaciones.
- **Cliente:** acceso únicamente a sus propios equipos, turnos y reparaciones.

`usuarios.cliente_id` es nullable y único. Los usuarios internos no necesitan vincularse con un registro de clientes. Las cuentas con rol Cliente sí deben tener ese vínculo. Esta condición debe validarse en el backend; no alcanza con ocultar opciones en el frontend.

El alta pública debe asignar siempre el rol Cliente desde el backend. Nunca se debe permitir que una persona elija Admin, Operator o Technician desde el formulario de registro.

## Relaciones e integridad

- Un cliente puede tener muchos equipos.
- Un cliente puede tener muchos turnos y reparaciones.
- Cada equipo pertenece a un cliente.
- Un equipo puede tener muchos turnos y reparaciones.
- Una reparación puede tener muchos repuestos.
- Un usuario puede tener un rol; un rol puede corresponder a muchos usuarios.
- Una cuenta Cliente se vincula con un único registro de clientes.

Las FK compuestas `(equipo_id, cliente_id)` en turnos y reparaciones garantizan que el equipo pertenezca al cliente indicado. Se usa `ON DELETE RESTRICT` para clientes/equipos referenciados y `ON DELETE CASCADE` para los repuestos dependientes de una reparación.

## Reglas derivadas de las rutas

- Clientes: email con formato válido; teléfono con entre 8 y 15 dígitos. No se permite eliminar clientes con equipos asociados.
- Equipos: deben asociarse a un cliente existente. No se permite eliminar equipos con reparaciones asociadas.
- Turnos: deben asociar un equipo con su cliente propietario. No se permiten dos turnos activos en la misma fecha y hora.
- Reparaciones: cliente y equipo deben corresponder; mano de obra y precios no pueden ser negativos; cantidad de repuestos debe ser un entero mayor que cero.
- Los estados y valores de garantía/procedencia se mantienen como `VARCHAR` en esta versión inicial.

Las validaciones de formato, pertenencia y conflictos de turnos deben seguir ejecutándose en el backend. La regla de conflicto de turnos debe comprobarse de forma segura dentro de una transacción al migrar a MySQL.

## Cálculo del total

El total de una reparación no se almacena como dato independiente. Se calcula como:

`mano_obra + SUM(cantidad * precio_unitario)`

Esto evita que el total quede desactualizado si se modifica un repuesto.

## Decisiones y pendientes de revisión

- `clienteNombre` y `equipoDescripcion` son datos derivados; se obtienen mediante JOIN.
- `createdAt` se representa mediante `creado_en`; se agrega `actualizado_en` para modificaciones.
- `garantia` de reparación es nullable porque la ruta la valida solo si se envía.
- Los tipos y longitudes son propuestas iniciales y deben cotejarse con los formularios y requisitos completos.
- No se implementan todavía Sequelize, migraciones, JWT, envío de emails, reCAPTCHA ni endpoints del portal de clientes.

## Alcance

Este entregable es el diseño. No modifica las rutas actuales ni reemplaza el almacenamiento en memoria del prototipo. El SQL debe probarse en un entorno local antes de considerarse una migración definitiva.


## Diagrama entidad-relación (DER)

- `bahia-fix-der.webp`: exportación visual del DER generado en MySQL Workbench.
- `bahia-fix-modelo.mwb`: conservar también el archivo editable de Workbench en el repositorio cuando esté disponible.

La imagen representa la distribución visual del modelo. El archivo SQL y el DBML siguen siendo las fuentes del diseño estructural.
