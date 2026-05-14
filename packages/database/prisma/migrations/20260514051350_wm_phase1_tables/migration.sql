-- RenameForeignKey
ALTER TABLE "askable_wm_instances" RENAME CONSTRAINT "askable_wm_instances_tenantId_definitionKey_definitionVersion_f" TO "askable_wm_instances_tenantId_definitionKey_definitionVers_fkey";

-- RenameIndex
ALTER INDEX "askable_wm_def_tenant_key_version" RENAME TO "askable_wm_definitions_tenantId_definitionKey_definitionVer_key";

-- RenameIndex
ALTER INDEX "askable_wm_instances_tenantId_definitionKey_definitionVersion_i" RENAME TO "askable_wm_instances_tenantId_definitionKey_definitionVersi_idx";

-- RenameIndex
ALTER INDEX "askable_wm_transition_instance_seq" RENAME TO "askable_wm_transitions_instanceId_seq_key";
