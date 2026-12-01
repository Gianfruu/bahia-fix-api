-- Bahía Fix - Modelo relacional para MySQL 8+
-- Diseño inicial basado en mock-data.js y las rutas actuales.
-- Revisar y probar en un entorno de desarrollo antes de usar en producción.

CREATE DATABASE IF NOT EXISTS bahia_fix
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE bahia_fix;

CREATE TABLE roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE,
  descripcion VARCHAR(150),
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE clientes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL,
  apellido VARCHAR(80) NOT NULL,
  telefono VARCHAR(30) NOT NULL,
  email VARCHAR(150) NOT NULL,
  localidad VARCHAR(100) NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  rol_id INT UNSIGNED NOT NULL,
  cliente_id INT UNSIGNED NULL UNIQUE,
  nombre VARCHAR(80) NOT NULL,
  apellido VARCHAR(80) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  email_verificado_en TIMESTAMP NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuarios_roles FOREIGN KEY (rol_id) REFERENCES roles(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_usuarios_clientes FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE equipos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT UNSIGNED NOT NULL,
  tipo VARCHAR(80) NOT NULL,
  marca VARCHAR(80) NOT NULL,
  modelo VARCHAR(100) NOT NULL,
  numero_serie VARCHAR(100) NOT NULL UNIQUE,
  estado VARCHAR(50) NOT NULL,
  garantia VARCHAR(50) NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_equipo_cliente UNIQUE (id, cliente_id),
  CONSTRAINT fk_equipos_clientes FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE turnos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT UNSIGNED NOT NULL,
  equipo_id INT UNSIGNED NOT NULL,
  fecha DATE NOT NULL,
  hora TIME NOT NULL,
  motivo VARCHAR(500) NOT NULL,
  procedencia VARCHAR(80) NOT NULL,
  estado VARCHAR(50) NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  INDEX ix_turnos_fecha_estado (fecha, estado),
  CONSTRAINT fk_turnos_equipo_cliente FOREIGN KEY (equipo_id, cliente_id)
    REFERENCES equipos(id, cliente_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE reparaciones (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT UNSIGNED NOT NULL,
  equipo_id INT UNSIGNED NOT NULL,
  fecha_ingreso DATE NOT NULL,
  motivo TEXT NOT NULL,
  estado VARCHAR(50) NOT NULL,
  garantia VARCHAR(50) NULL,
  observaciones TEXT NULL,
  mano_obra DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  INDEX ix_reparaciones_estado_fecha (estado, fecha_ingreso),
  CONSTRAINT chk_reparaciones_mano_obra CHECK (mano_obra >= 0),
  CONSTRAINT fk_reparaciones_equipo_cliente FOREIGN KEY (equipo_id, cliente_id)
    REFERENCES equipos(id, cliente_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE reparacion_repuestos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reparacion_id INT UNSIGNED NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  cantidad INT UNSIGNED NOT NULL,
  precio_unitario DECIMAL(12,2) NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_repuestos_reparacion (reparacion_id),
  CONSTRAINT chk_repuestos_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_repuestos_precio CHECK (precio_unitario >= 0),
  CONSTRAINT fk_repuestos_reparaciones FOREIGN KEY (reparacion_id)
    REFERENCES reparaciones(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO roles (nombre, descripcion) VALUES
  ('Admin', 'Administración completa del sistema'),
  ('Operator', 'Atención y gestión operativa de clientes, equipos y turnos'),
  ('Technician', 'Consulta y gestión técnica de reparaciones'),
  ('Cliente', 'Acceso del cliente a sus propios equipos, turnos y reparaciones');

-- El vínculo usuarios.cliente_id es opcional: los usuarios internos no lo necesitan.
-- Para cuentas con rol Cliente, el backend debe exigir cliente_id y restringir
-- todas las consultas al cliente autenticado. Para los otros roles debe quedar NULL.
-- La regla de rol/cliente_id se valida en la capa de aplicación.
-- clienteNombre y equipoDescripcion son datos derivados y se obtienen mediante JOIN.
-- El total de reparación se calcula como mano_obra + SUM(cantidad * precio_unitario);
-- no se almacena para evitar inconsistencias.
-- Los estados, garantía y procedencia se mantienen como VARCHAR en esta primera versión.
-- La disponibilidad de un turno debe validarse en el backend dentro de una transacción:
-- no permitir dos turnos no cancelados con la misma fecha y hora.
