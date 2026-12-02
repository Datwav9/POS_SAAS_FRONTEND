"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddCustomerNumberToCustomer1787401000000 = void 0;
class AddCustomerNumberToCustomer1787401000000 {
    name = "AddCustomerNumberToCustomer1787401000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "customers" ADD "customerNumber" character varying(50)`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN "customerNumber"`);
    }
}
exports.AddCustomerNumberToCustomer1787401000000 = AddCustomerNumberToCustomer1787401000000;
