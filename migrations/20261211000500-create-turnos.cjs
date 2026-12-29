'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("turnos", {
      id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true },
      cliente_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      equipo_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      fecha: { type: Sequelize.DATEONLY, allowNull: false },
      hora: { type: Sequelize.TIME, allowNull: false },
      motivo: { type: Sequelize.STRING(500), allowNull: false },
      procedencia: { type: Sequelize.STRING(80), allowNull: false },
      estado: { type: Sequelize.STRING(50), allowNull: false },
      creado_en: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      actualizado_en: { type: Sequelize.DATE, allowNull: true, defaultValue: null }
    }, { engine: "InnoDB" });

    await queryInterface.addIndex("turnos", ["fecha", "estado"], { name: "ix_turnos_fecha_estado" });

    await queryInterface.sequelize.query(`
      ALTER TABLE turnos
      ADD CONSTRAINT fk_turnos_equipo_cliente
      FOREIGN KEY (equipo_id, cliente_id)
      REFERENCES equipos (id, cliente_id)
      ON UPDATE CASCADE
      ON DELETE RESTRICT
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("turnos");
  }
};
