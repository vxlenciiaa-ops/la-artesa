# La Artesa · Bloque 05 · Validación previa

El inventario permanece apagado en el cliente por defecto. No aplicar el SQL de inventario al proyecto real. La consulta 05_revision.sql solo lee metadatos. No compartir claves ni datos personales.

## Antes de conectar una base de pruebas

1. Contrastar la consulta de metadatos con el esquema local de tests/inventory/fixture.sql. Este último solo sirve en una base local vacía. Revisar tipos, columnas obligatorias, políticas RLS reales y permisos de las funciones. Verificar que la pertenencia al equipo solo se puede modificar con permisos adecuados.
2. Revisar create-order y el RPC que genera pedidos. La cabecera y todas sus líneas deben escribirse en una sola transacción del servidor, con precios recalculados, formatos activos, cantidades positivas, validación de reintentos y límites de abuso. Si se hacen varias llamadas REST separadas, parar y adaptar primero la creación. Las líneas deben ser inmutables. Impedir escrituras directas de clientes en pedidos, líneas y pagos.
3. Probar 05_inventario.sql solo en una copia aislada compatible. El SQL instala disparadores de inmediato, independientemente de la bandera del cliente. El esquema privado no debe exponerse por la API. Las líneas históricas no originan descuentos retroactivos. Revisar los pedidos abiertos antes de una futura migración.
4. En la copia de prueba activar VITE_INVENTARIO=1 y reiniciar Vite. Registrar recuentos físicos por formato desde administración. Un formato sin recuento no se compra. Comprobar el catálogo como invitado y el panel con un administrador. No activar en producción hasta validar datos, transacciones y permisos.

## Reglas

- Añadir a la cesta no reserva. Al insertar la línea del pedido, el servidor bloquea el recuento del formato y reserva durante 15 minutos. La disponibilidad excluye las reservas vigentes y se recalcula al consultar. No se necesita un proceso programado.
- Un pago marcado como pagado mantiene la reserva hasta preparación. Solo se descuenta una vez al coincidir pago y preparación. Un cobro tardío sin unidades requiere revisión. Antes del descuento, un fallo, una cancelación o un reembolso liberan la reserva. Después, solo se repone mediante ajuste manual con motivo.
- Un formato en Próximamente no acepta pedidos nuevos. Las copias se crean inactivas con cero piezas, sin archivos compartidos. Revisar datos alimentarios, precios y formatos antes de publicar.
- No hay pasarela real en este bloque. No usar la marca manual de pago como verificación bancaria. Adaptar al webhook y a la conciliación en el bloque de pagos.

## Pruebas reproducibles de base de datos

Solo en una base PostgreSQL 16 local vacía y desechable, con un usuario de pruebas que pueda crear roles y con psycopg 3 en el entorno de pruebas. No se han añadido dependencias a la tienda.

1. Ejecutar tests/inventory/fixture.sql.
2. Ejecutar supabase/staging/05_inventario.sql.
3. Ejecutar tests/inventory/check.py con Python y la misma conexión local configurada mediante las variables PG de PostgreSQL.

Descartar la base de pruebas después. Desactivar la bandera del cliente por sí sola no desinstala los disparadores.

## Actualización 05B · Pedido atómico

La versión original de create-order escribe en dos llamadas separadas. La nueva versión necesita 05_inventario.sql y después 05b_pedido.sql en una base aislada. No activar parcialmente. Revisar antes con 05b_revision.sql (solo lectura), verificar el trigger de historial y los permisos de las funciones y de las tablas. Revisar en particular TRUNCATE, REFERENCES y TRIGGER antes del despliegue. El entorno de prueba debe tener la función consume_rate_limit y los secretos de su propio proyecto.

Solo en pruebas, publicar allí supabase/functions/create-order/index.ts junto con esa versión del esquema y probar como invitado. El RPC de escritura solo se concede al rol de servicio. Los precios se obtienen del servidor. Una solicitud que llega dos veces con el mismo identificador se rechaza la segunda vez. La pestaña conserva el identificador de reintento para la misma cesta, sin datos de contacto. Si se perdió la primera respuesta no se devuelve el código privado de nuevo. Los clientes antiguos sin identificador no cuentan con protección entre reintentos. Verificar los casos de error antes de plantear la puesta en producción.

Los tests adicionales requieren ejecutar tests/inventory/checkout_fixture.sql después de check.py, instalar 05b_pedido.sql y ejecutar tests/inventory/checkout.py en la misma base desechable. Se simula el historial de alta. No se han verificado las políticas, funciones ni credenciales del proyecto real.
