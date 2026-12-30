'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("usuarios", {
      id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true },
      rol_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      cliente_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, unique: true },
      nombre: { type: Sequelize.STRING(80), allowNull: false },
      apellido: { type: Sequelize.STRING(80), allowNull: false },
      email: { type: Sequelize.STRING(150), allowNull: false, unique: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: false },
      activo: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      email_verificado_en: { type: Sequelize.DATE, allowNull: true },
      creado_en: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      actualizado_en: { type: Sequelize.DATE, allowNull: true, defaultValue: null }
    }, { engine: "InnoDB" });

    await queryInterface.addConstraint("usuarios", {
      fields: ["rol_id"],
      type: "foreign key",
      name: "fk_usuarios_roles",
      references: { table: "roles", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    });

    await queryInterface.addConstraint("usuarios", {
      fields: ["cliente_id"],
      type: "foreign key",
      name: "fk_usuarios_clientes",
      references: { table: "clientes", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("usuarios");
  }
};
