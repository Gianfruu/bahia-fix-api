'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("clientes", {
      id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true },
      nombre: { type: Sequelize.STRING(80), allowNull: false },
      apellido: { type: Sequelize.STRING(80), allowNull: false },
      telefono: { type: Sequelize.STRING(30), allowNull: false },
      email: { type: Sequelize.STRING(150), allowNull: false },
      localidad: { type: Sequelize.STRING(100), allowNull: false },
      creado_en: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      actualizado_en: { type: Sequelize.DATE, allowNull: true, defaultValue: null }
    }, { engine: "InnoDB" });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("clientes");
  }
};
