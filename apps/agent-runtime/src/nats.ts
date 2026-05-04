import {
  AckPolicy,
  connect,
  DeliverPolicy,
  JSONCodec,
  ReplayPolicy,
  type JetStreamClient,
  type JetStreamManager,
  type NatsConnection
} from "nats";
import { config } from "./config.js";

const codec = JSONCodec<Record<string, unknown>>();

export type NatsContext = {
  nc: NatsConnection;
  js: JetStreamClient;
  jsm: JetStreamManager;
};

export const connectNats = async (): Promise<NatsContext> => {
  const retryDelayMs = 2000;

  while (true) {
    try {
      const nc = await connect({
        servers: config.natsUrl,
        maxReconnectAttempts: -1
      });
      const js = nc.jetstream();
      const jsm = await nc.jetstreamManager();
      await ensureJetStreamResources(jsm);
      return { nc, js, jsm };
    } catch (error) {
      console.error(
        `NATS connect failed (will retry in ${retryDelayMs}ms):`,
        String(error)
      );
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
};

const upsertStream = async (
  jsm: JetStreamManager,
  name: string,
  subjects: string[]
): Promise<void> => {
  try {
    await jsm.streams.info(name);
    await jsm.streams.update(name, { subjects });
  } catch {
    await jsm.streams.add({ name, subjects });
  }
};

export const ensureJetStreamResources = async (
  jsm: JetStreamManager
): Promise<void> => {
  await upsertStream(jsm, config.taskStream, [config.taskSubject]);
  await upsertStream(jsm, config.statusStream, [`${config.statusSubjectPrefix}.*`]);

  try {
    await jsm.consumers.info(config.taskStream, config.workerConsumerDurable);
  } catch {
    await jsm.consumers.add(config.taskStream, {
      durable_name: config.workerConsumerDurable,
      ack_policy: AckPolicy.Explicit,
      deliver_policy: DeliverPolicy.All,
      replay_policy: ReplayPolicy.Instant,
      filter_subject: config.taskSubject
    });
  }
};

export const encodeJson = (payload: Record<string, unknown>): Uint8Array =>
  codec.encode(payload);

export const decodeJson = <T>(payload: Uint8Array): T =>
  codec.decode(payload) as T;
