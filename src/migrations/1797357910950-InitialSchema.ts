import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1797357910950 implements MigrationInterface {
    name = 'InitialSchema1797357910950'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`categories\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, UNIQUE INDEX \`IDX_8b0be371d28245da6e4f4b6187\` (\`name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`books\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL, \`version\` int NOT NULL, \`id\` int NOT NULL AUTO_INCREMENT, \`title\` varchar(150) NOT NULL, \`isbn\` varchar(20) NOT NULL, \`description\` text NULL, \`price\` float NOT NULL, \`stock\` int NOT NULL DEFAULT '0', \`year\` int NOT NULL, \`status\` enum ('AVAILABLE', 'UNAVAILABLE') NOT NULL DEFAULT 'AVAILABLE', \`cover\` varchar(255) NULL, \`authorId\` int NULL, UNIQUE INDEX \`IDX_54337dc30d9bb2c3fadebc6909\` (\`isbn\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`authors\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`email\` varchar(255) NOT NULL, UNIQUE INDEX \`IDX_ea066641108f693660071dfa79\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`book_translations\` (\`bookId\` int NOT NULL, \`language\` varchar(5) NOT NULL, PRIMARY KEY (\`bookId\`, \`language\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`profiles\` (\`id\` int NOT NULL AUTO_INCREMENT, \`firstName\` varchar(255) NOT NULL, \`lastName\` varchar(255) NOT NULL, \`phone\` varchar(255) NOT NULL, \`userId\` varchar(36) NULL, UNIQUE INDEX \`REL_315ecd98bd1a42dcf2ec4e2e98\` (\`userId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`users\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL, \`version\` int NOT NULL, \`id\` varchar(36) NOT NULL, \`email\` varchar(255) NOT NULL, \`password\` varchar(255) NOT NULL, \`resetTokenHash\` varchar(64) NULL, \`resetTokenExpiresAt\` datetime NULL, \`role\` enum ('ADMIN', 'STUDENT') NOT NULL DEFAULT 'STUDENT', UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`loans\` (\`id\` int NOT NULL AUTO_INCREMENT, \`borrowedAt\` datetime NOT NULL, \`dueDate\` datetime NOT NULL, \`returnedAt\` datetime NULL, \`bookId\` int NOT NULL, \`userId\` varchar(36) NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`books_categories\` (\`booksId\` int NOT NULL, \`categoriesId\` varchar(36) NOT NULL, INDEX \`IDX_a1ddc2a8f7623603cfdb059673\` (\`booksId\`), INDEX \`IDX_94ed1a076f32876f0a15626dd8\` (\`categoriesId\`), PRIMARY KEY (\`booksId\`, \`categoriesId\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`books\` ADD CONSTRAINT \`FK_54f49efe2dd4d2850e736e9ab86\` FOREIGN KEY (\`authorId\`) REFERENCES \`authors\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`profiles\` ADD CONSTRAINT \`FK_315ecd98bd1a42dcf2ec4e2e985\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`loans\` ADD CONSTRAINT \`FK_aad54a9134e293d4d3be70db995\` FOREIGN KEY (\`bookId\`) REFERENCES \`books\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`loans\` ADD CONSTRAINT \`FK_4c2ab4e556520045a2285916d45\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`books_categories\` ADD CONSTRAINT \`FK_a1ddc2a8f7623603cfdb0596732\` FOREIGN KEY (\`booksId\`) REFERENCES \`books\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE \`books_categories\` ADD CONSTRAINT \`FK_94ed1a076f32876f0a15626dd8c\` FOREIGN KEY (\`categoriesId\`) REFERENCES \`categories\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`CREATE TABLE \`query-result-cache\` (\`id\` int NOT NULL AUTO_INCREMENT, \`identifier\` varchar(255) NULL, \`time\` bigint NOT NULL, \`duration\` int NOT NULL, \`query\` text NOT NULL, \`result\` text NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE \`query-result-cache\``);
        await queryRunner.query(`ALTER TABLE \`books_categories\` DROP FOREIGN KEY \`FK_94ed1a076f32876f0a15626dd8c\``);
        await queryRunner.query(`ALTER TABLE \`books_categories\` DROP FOREIGN KEY \`FK_a1ddc2a8f7623603cfdb0596732\``);
        await queryRunner.query(`ALTER TABLE \`loans\` DROP FOREIGN KEY \`FK_4c2ab4e556520045a2285916d45\``);
        await queryRunner.query(`ALTER TABLE \`loans\` DROP FOREIGN KEY \`FK_aad54a9134e293d4d3be70db995\``);
        await queryRunner.query(`ALTER TABLE \`profiles\` DROP FOREIGN KEY \`FK_315ecd98bd1a42dcf2ec4e2e985\``);
        await queryRunner.query(`ALTER TABLE \`books\` DROP FOREIGN KEY \`FK_54f49efe2dd4d2850e736e9ab86\``);
        await queryRunner.query(`DROP INDEX \`IDX_94ed1a076f32876f0a15626dd8\` ON \`books_categories\``);
        await queryRunner.query(`DROP INDEX \`IDX_a1ddc2a8f7623603cfdb059673\` ON \`books_categories\``);
        await queryRunner.query(`DROP TABLE \`books_categories\``);
        await queryRunner.query(`DROP TABLE \`loans\``);
        await queryRunner.query(`DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``);
        await queryRunner.query(`DROP TABLE \`users\``);
        await queryRunner.query(`DROP INDEX \`REL_315ecd98bd1a42dcf2ec4e2e98\` ON \`profiles\``);
        await queryRunner.query(`DROP TABLE \`profiles\``);
        await queryRunner.query(`DROP TABLE \`book_translations\``);
        await queryRunner.query(`DROP INDEX \`IDX_ea066641108f693660071dfa79\` ON \`authors\``);
        await queryRunner.query(`DROP TABLE \`authors\``);
        await queryRunner.query(`DROP INDEX \`IDX_54337dc30d9bb2c3fadebc6909\` ON \`books\``);
        await queryRunner.query(`DROP TABLE \`books\``);
        await queryRunner.query(`DROP INDEX \`IDX_8b0be371d28245da6e4f4b6187\` ON \`categories\``);
        await queryRunner.query(`DROP TABLE \`categories\``);
    }

}
