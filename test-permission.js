const { PermissionLevel } = require('@prisma/client');

console.log('PermissionLevel object:', PermissionLevel);
console.log('Keys:', Object.keys(PermissionLevel || {}));
console.log('Values:', Object.values(PermissionLevel || {}));