'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("roles", {
      id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true },
      nombre: { type: Sequelize.STRING(30), allowNull: false, unique: true },
      descripcion: { type: Sequelize.STRING(150), allowNull: true },
      creado_en: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") }
    }, { engine: "InnoDB" });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("roles");
  }
};
