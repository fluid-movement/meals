// Entry for `pnpm auth:schema` (Better Auth CLI). The pool connects lazily and the generator never
// queries, so no database or env is needed.
import { createAuth } from './auth';
import { createDb } from './db/index';

export const auth = createAuth(createDb('postgres://localhost/unused'));
