'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("reparaciones", {
      id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true },
      cliente_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      equipo_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      fecha_ingreso: { type: Sequelize.DATEONLY, allowNull: false },
      motivo: { type: Sequelize.TEXT, allowNull: false },
      estado: { type: Sequelize.STRING(50), allowNull: false },
      garantia: { type: Sequelize.STRING(50), allowNull: true },
      observaciones: { type: Sequelize.TEXT, allowNull: true },
      mano_obra: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0.00 },
      creado_en: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      actualizado_en: { type: Sequelize.DATE, allowNull: true, defaultValue: null }
    }, { engine: "InnoDB" });

    await queryInterface.addIndex("reparaciones", ["estado", "fecha_ingreso"], { name: "ix_reparaciones_estado_fecha" });

    await queryInterface.sequelize.query(`
      ALTER TABLE reparaciones
      ADD CONSTRAINT chk_reparaciones_mano_obra CHECK (mano_obra >= 0)
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE reparaciones
      ADD CONSTRAINT fk_reparaciones_equipo_cliente
      FOREIGN KEY (equipo_id, cliente_id)
      REFERENCES equipos (id, cliente_id)
      ON UPDATE CASCADE
      ON DELETE RESTRICT
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("reparaciones");
  }
};
