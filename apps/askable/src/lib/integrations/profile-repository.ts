import prisma from '@repo/database';
import type { Prisma } from '@repo/database/client';
import {
  resolveDefaultConnectorVersion,
  validateAndHashProfileSave,
  type ProfileSaveInput,
} from '@repo/integrations/profile';

/**
 * Upserts integration profile + op configs for a tenant connection.
 */
export async function upsertIntegrationProfile(
  tenantId: string,
  connectionId: string,
  vendor: string,
  input: ProfileSaveInput,
): Promise<{ profileContentHash: string; profileId: string }> {

  const connectorVersion =
    input.connectorVersion ||
    resolveDefaultConnectorVersion(
      vendor,
      input.opConfigs.map((op) => op.opId),
    );
  const validated = validateAndHashProfileSave(vendor, {
    ...input,
    connectorVersion,
  });

  const profileId = await prisma.$transaction(async (tx) => {
    const existing = await tx.integrationProfile.findFirst({
      where: { connectionId, tenantId },
    });

    const header = {
      tenantId,
      connectionId,
      cron: input.cron ?? null,
      timeZone: input.timeZone ?? `UTC`,
      dedupeKeyTemplate: input.dedupeKeyTemplate ?? null,
      profileContentHash: validated.profileContentHash,
      connectorVersion: validated.connectorVersion,
    };

    let profileRowId: string;
    if (existing) {
      const updated = await tx.integrationProfile.update({
        where: { id: existing.id },
        data: header,
      });
      profileRowId = updated.id;
      await tx.integrationProfileOpConfig.deleteMany({
        where: { profileId: existing.id },
      });
    } else {
      const created = await tx.integrationProfile.create({
        data: header,
      });
      profileRowId = created.id;
    }

    if (input.opConfigs.length > 0) {
      await tx.integrationProfileOpConfig.createMany({
        data: input.opConfigs.map((op) => ({
          tenantId,
          connectionId,
          profileId: profileRowId,
          opId: op.opId,
          fieldMap: (op.fieldMap ?? {}) as Prisma.InputJsonValue,
          filters: (op.filters ?? undefined) as Prisma.InputJsonValue | undefined,
          writeAllowlist: (op.writeAllowlist ??
            undefined) as Prisma.InputJsonValue | undefined,
        })),
      });
    }

    return profileRowId;
  });

  return {
    profileContentHash: validated.profileContentHash,
    profileId,
  };

}
