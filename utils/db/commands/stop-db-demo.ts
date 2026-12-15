import { stopPostgresDatabase } from '../base/pg-database';
import { logger } from '../../logging/debug';

const log = logger('db');


async function main(): Promise<void> {
  log.info('\n============================================================');
  log.info('                 STOP POSTGRESQL DATABASE');
  log.info('============================================================\n');

  try {
    log.info('Stopping database...\n');
    await stopPostgresDatabase();
    log.info('\nDatabase stopped successfully.\n');
  } catch (error) {
    log.error('Error stopping database:', error);
    process.exit(1);
  }
}

main();
