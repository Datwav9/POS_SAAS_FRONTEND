"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddRfcToTicketConfiguration1787400000000 = void 0;
class AddRfcToTicketConfiguration1787400000000 {
    name = "AddRfcToTicketConfiguration1787400000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "ticket_configurations" ADD "companyRfc" character varying(13)`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "ticket_configurations" DROP COLUMN "companyRfc"`);
    }
}
exports.AddRfcToTicketConfiguration1787400000000 = AddRfcToTicketConfiguration1787400000000;
