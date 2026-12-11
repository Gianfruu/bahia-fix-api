'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("equipos", {
      id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true },
      cliente_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      tipo: { type: Sequelize.STRING(80), allowNull: false },
      marca: { type: Sequelize.STRING(80), allowNull: false },
      modelo: { type: Sequelize.STRING(100), allowNull: false },
      numero_serie: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      estado: { type: Sequelize.STRING(50), allowNull: false },
      garantia: { type: Sequelize.STRING(50), allowNull: false },
      creado_en: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      actualizado_en: { type: Sequelize.DATE, allowNull: true, defaultValue: null }
    }, { engine: "InnoDB" });

    await queryInterface.addConstraint("equipos", {
      fields: ["id", "cliente_id"],
      type: "unique",
      name: "uq_equipo_cliente"
    });

    await queryInterface.addConstraint("equipos", {
      fields: ["cliente_id"],
      type: "foreign key",
      name: "fk_equipos_clientes",
      references: { table: "clientes", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("equipos");
  }
};
