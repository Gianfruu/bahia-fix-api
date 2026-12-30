'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("reparacion_repuestos", {
      id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true },
      reparacion_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      descripcion: { type: Sequelize.STRING(255), allowNull: false },
      cantidad: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      precio_unitario: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      creado_en: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") }
    }, { engine: "InnoDB" });

    await queryInterface.addIndex("reparacion_repuestos", ["reparacion_id"], { name: "ix_repuestos_reparacion" });

    await queryInterface.sequelize.query(`
      ALTER TABLE reparacion_repuestos
      ADD CONSTRAINT chk_repuestos_cantidad CHECK (cantidad > 0)
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE reparacion_repuestos
      ADD CONSTRAINT chk_repuestos_precio CHECK (precio_unitario >= 0)
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE reparacion_repuestos
      ADD CONSTRAINT fk_repuestos_reparaciones
      FOREIGN KEY (reparacion_id)
      REFERENCES reparaciones (id)
      ON UPDATE CASCADE
      ON DELETE CASCADE
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("reparacion_repuestos");
  }
};
