/**
 * Quality gate: ensure the demo operator can authenticate.
 * Uses hashPassword/verifyPassword + ensureDemoUser (self-heals broken agent seeds).
 *
 *   npm run auth:verify-demo
 */
import { ensureDemoUser } from '../src/lib/auth/service';
import { verifyPassword } from '../src/lib/auth/password';
import { getDatabaseService } from '../src/lib/db';
import { getAppTenantId } from '../src/lib/db/config';
import { resolveDemoUserEmail } from '../src/lib/constants';

async function main() {
  const password = process.env.STARTER_DEMO_PASSWORD?.trim() || 'demo-password';
  const ensured = await ensureDemoUser();
  if (ensured.ok === false) {
    console.error('ensureDemoUser failed:', ensured.error);
    process.exit(1);
  }

  const email = resolveDemoUserEmail().toLowerCase();
  const found = await getDatabaseService().findUserByEmail({ tenantId: getAppTenantId() }, email);
  if (!found.success || !found.data) {
    console.error('Demo user missing after ensureDemoUser');
    process.exit(1);
  }
  if (!verifyPassword(password, found.data.passwordHash)) {
    console.error('Demo password hash still fails verifyPassword after ensureDemoUser');
    process.exit(1);
  }

  console.log(`Demo login OK for ${email} (tenant ${getAppTenantId()})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
