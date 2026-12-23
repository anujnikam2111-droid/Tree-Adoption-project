import assert from 'node:assert/strict';
import {
  AdminAdoptionListQuerySchema,
  AdminUserListQuerySchema,
  UpdateUserRoleSchema,
} from '../schemas/admin.schemas.js';
import { CONFIG } from '../config/constants.js';

assert.equal(CONFIG.ROLES.ADMIN, 'ADMIN');
assert.equal(AdminUserListQuerySchema.parse({ page: '2', limit: '25' }).page, 2);
assert.equal(AdminUserListQuerySchema.parse({ role: 'ADMIN' }).role, 'ADMIN');
assert.throws(() => AdminUserListQuerySchema.parse({ role: 'SUPERADMIN' }));
assert.throws(() => AdminUserListQuerySchema.parse({ limit: '500' }));
assert.throws(() => AdminUserListQuerySchema.parse({ unknown: true }));

assert.equal(UpdateUserRoleSchema.parse({ role: 'NGO', organizationId: 'org-ngo-01' }).organizationId, 'org-ngo-01');
assert.equal(UpdateUserRoleSchema.parse({ role: 'ADOPTER', organizationId: null }).organizationId, null);
assert.equal(UpdateUserRoleSchema.parse({ role: 'GOVERNMENT' }).role, 'GOVERNMENT');
assert.throws(() => UpdateUserRoleSchema.parse({ role: 'SUPERADMIN' }));
assert.throws(() => UpdateUserRoleSchema.parse({ role: 'NGO', organizationId: '' }));
assert.throws(() => UpdateUserRoleSchema.parse({ role: 'NGO', organizationId: 'org/ngo-01' }));
assert.throws(() => UpdateUserRoleSchema.parse({ role: 'NGO', extra: true }));

assert.equal(AdminAdoptionListQuerySchema.parse({ page: '2', limit: '25' }).page, 2);
assert.equal(AdminAdoptionListQuerySchema.parse({ status: 'ACTIVE' }).status, 'ACTIVE');
assert.equal(AdminAdoptionListQuerySchema.parse({ search: 'sundarbans' }).search, 'sundarbans');
assert.throws(() => AdminAdoptionListQuerySchema.parse({ limit: '500' }));
assert.throws(() => AdminAdoptionListQuerySchema.parse({ page: '0' }));
assert.throws(() => AdminAdoptionListQuerySchema.parse({ unknown: true }));

console.log('Admin schema tests passed.');
