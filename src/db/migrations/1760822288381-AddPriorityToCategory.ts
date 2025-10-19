import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPriorityToCategory1760822288381 implements MigrationInterface {
  name = 'AddPriorityToCategory1760822288381';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`categories\` ADD \`priority\` int NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`products\` ADD \`priority\` int NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`categories\` CHANGE \`description\` \`description\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`products\` CHANGE \`description\` \`description\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`products\` CHANGE \`stock_quantity\` \`stock_quantity\` int NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`products\` CHANGE \`is_active\` \`is_active\` tinyint NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`communication_request\` CHANGE \`phone\` \`phone\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`communication_request\` CHANGE \`message\` \`message\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`phone\` \`phone\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`address\` \`address\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`email\` \`email\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`tikTok\` \`tikTok\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`instagram\` \`instagram\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`facebook\` \`facebook\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`youtube\` \`youtube\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`twitter\` \`twitter\` text NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`twitter\` \`twitter\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`youtube\` \`youtube\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`facebook\` \`facebook\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`instagram\` \`instagram\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`tikTok\` \`tikTok\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`email\` \`email\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`address\` \`address\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`co_information\` CHANGE \`phone\` \`phone\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`communication_request\` CHANGE \`message\` \`message\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`communication_request\` CHANGE \`phone\` \`phone\` text NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`products\` CHANGE \`is_active\` \`is_active\` tinyint NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`products\` CHANGE \`stock_quantity\` \`stock_quantity\` int NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`products\` CHANGE \`description\` \`description\` varchar(255) NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`categories\` CHANGE \`description\` \`description\` varchar(255) NULL DEFAULT 'NULL'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`products\` DROP COLUMN \`priority\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`categories\` DROP COLUMN \`priority\``,
    );
  }
}
