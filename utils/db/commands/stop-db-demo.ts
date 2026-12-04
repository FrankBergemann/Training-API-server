import { stopPostgresDatabase } from '../base/pg-database';

async function main(): Promise<void> {
  // console.log('\n============================================================');
  // console.log('                 STOP POSTGRESQL DATABASE');
  // console.log('============================================================\n');

  try {
    // console.log('Stopping database...\n');
    await stopPostgresDatabase();
    // console.log('\nDatabase stopped successfully.\n');
  } catch (error) {
    console.error('Error stopping database:', error);
    process.exit(1);
  }
}

main();
