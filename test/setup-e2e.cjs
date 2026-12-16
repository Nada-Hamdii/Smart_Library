const { randomBytes } = require('node:crypto');
Object.assign(process.env, {
  NODE_ENV: 'test',
  DB_HOST: 'mysql-e2e',
  DB_PORT: '3306',
  DB_USERNAME: 'e2e',
  DB_PASSWORD: 'e2e-local',
  DB_NAME: 'smart_library_e2e',
  DB_SYNC: 'false',
  MAIL_HOST: 'mailpit',
  MAIL_PORT: '1025',
  MAIL_FROM: 'tests@example.test',
  LOAN_DAYS: '14',
  JWT_SECRET: randomBytes(32).toString('hex'),
});
