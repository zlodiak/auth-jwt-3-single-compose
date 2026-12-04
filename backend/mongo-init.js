db = db.getSiblingDB('jwt');

db.users.insertMany([
  {
    login: 'admin',
    passwordHash: '$2b$12$M4GgV5OURPfv2zNQjIr5POTPy0UqhxJWq/8nqsGvjbnmyttd5vEq.', // замените на реальный хэш из Compass
    role: 'admin'
  },
  {
    login: 'editor',
    passwordHash: '$2b$12$B8S7ier/CxCpID3IfST7AO570R3Hokg3nL3VHrmEVqK.kHSg0YlHe',
    role: 'editor'
  },
  {
    login: 'viewer',
    passwordHash: '$2b$12$3lZtNykDT.Sd7Dy3QxShS.iMz2L6CKuaWywM.YjPeWGwNZM4dEIVq',
    role: 'viewer'
  }
]);
