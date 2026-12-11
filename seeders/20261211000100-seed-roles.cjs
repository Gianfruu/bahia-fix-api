'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      INSERT INTO roles (nombre, descripcion)
      VALUES
        ('Admin', 'Administración completa del sistema'),
        ('Operator', 'Atención y gestión operativa de clientes, equipos y turnos'),
        ('Technician', 'Consulta y gestión técnica de reparaciones'),
        ('Cliente', 'Acceso del cliente a sus propios equipos, turnos y reparaciones')
      ON DUPLICATE KEY UPDATE
        descripcion = VALUES(descripcion)
    `);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("roles", {
      nombre: ["Admin", "Operator", "Technician", "Cliente"]
    });
  }
};
