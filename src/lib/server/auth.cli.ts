// Entry for `pnpm auth:schema` (Better Auth CLI). Uses an in-memory DB, so no env is needed.
import { createAuth } from './auth';
import { createDb } from './db/index';

export const auth = createAuth(createDb(':memory:'));
