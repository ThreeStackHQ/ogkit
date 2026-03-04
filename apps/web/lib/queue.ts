import { Queue } from "bullmq";

let _renderQueue: Queue | null = null;

export function getRenderQueue(): Queue {
  if (!_renderQueue) {
    _renderQueue = new Queue("og-render", {
      connection: {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: parseInt(process.env.REDIS_PORT || "6379"),
        password: process.env.REDIS_PASSWORD,
      },
    });
  }
  return _renderQueue;
}
