/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/dev/avatar/page
 *
 * Dev preview page: Askable agent id in the URL, Protoface avatar from env default.
 */

import { notFound } from 'next/navigation';
import AvatarDemoClient from './AvatarDemoClient';

type AvatarDemoPageProps = {
  params: Promise<{ id: string }>;
};

const AGENT_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/;
const AVATAR_ID_PATTERN = /^av_[A-Za-z0-9_-]+$/;

export default async function AvatarDemoPage({ params }: AvatarDemoPageProps) {
  const { id: agentId } = await params;
  if (!AGENT_ID_PATTERN.test(agentId)) {
    notFound();
  }

  const avatarId = process.env.PROTOFACE_DEFAULT_AVATAR_ID?.trim() || '';
  if (!AVATAR_ID_PATTERN.test(avatarId)) {
    notFound();
  }

  return <AvatarDemoClient agentId={agentId} avatarId={avatarId} />;
}
