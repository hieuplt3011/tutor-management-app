import {
  Model, DataTypes, InferAttributes, InferCreationAttributes,
  CreationOptional, Sequelize,
} from "sequelize";

export class User extends Model<
  InferAttributes<User>,
  InferCreationAttributes<User>
> {
  declare id: CreationOptional<number>;
  declare email: string;
  declare name: string | null;
  declare image: string | null;
  declare passwordHash: string | null;
  declare pushSubscription: object | null;
  declare notificationEmail: string | null;
  declare pushEnabled: CreationOptional<boolean>;
  declare emailEnabled: CreationOptional<boolean>;
  declare bankBin: string | null;
  declare bankAccount: string | null;
  declare bankHolder: string | null;
  declare defaultFee: CreationOptional<number | string>;
  declare chargeUnexcused: CreationOptional<boolean>;
  /** Name printed at the top of fee slips, e.g. "Trung Hiếu". Falls back to `name`. */
  declare slipTitle: string | null;
  /** Day of the month a fee period starts (1–28). 1 = calendar months. */
  declare billingDay: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initUser(sequelize: Sequelize) {
  User.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      email: { type: DataTypes.STRING, allowNull: false, unique: true },
      name: { type: DataTypes.STRING, allowNull: true },
      image: { type: DataTypes.STRING, allowNull: true },
      passwordHash: { type: DataTypes.STRING, allowNull: true },
      pushSubscription: { type: DataTypes.JSONB, allowNull: true },
      notificationEmail: { type: DataTypes.STRING, allowNull: true },
      pushEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
      emailEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
      bankBin: { type: DataTypes.STRING(10), allowNull: true },
      bankAccount: { type: DataTypes.STRING(40), allowNull: true },
      bankHolder: { type: DataTypes.STRING, allowNull: true },
      defaultFee: { type: DataTypes.DECIMAL(15, 0), allowNull: false, defaultValue: 0 },
      chargeUnexcused: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      slipTitle: { type: DataTypes.STRING, allowNull: true },
      billingDay: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "users" }
  );
}
