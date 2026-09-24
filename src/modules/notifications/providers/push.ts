import "server-only";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export type PushMessage = {
  title: string;
  body: string;
  url: string;
};

export type PushTarget = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

export interface PushProvider {
  send(target: PushTarget, message: PushMessage): Promise<void>;
}

class ConsolePushProvider implements PushProvider {
  async send(target: PushTarget, message: PushMessage) {
    if (env.NODE_ENV === "production") {
      throw new Error("A production push provider must be configured");
    }
    logger.info("notification.push.console", {
      endpoint: target.endpoint.slice(0, 48),
      title: message.title,
    });
  }
}

class WebPushProvider implements PushProvider {
  async send(target: PushTarget, message: PushMessage) {
    const { default: webPush } = await import("web-push");
    if (
      !env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
      !env.VAPID_PRIVATE_KEY ||
      !env.VAPID_SUBJECT
    ) {
      throw new Error("VAPID keys are required for web push");
    }
    webPush.setVapidDetails(
      env.VAPID_SUBJECT,
      env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
      env.VAPID_PRIVATE_KEY,
    );
    await webPush.sendNotification(
      { endpoint: target.endpoint, keys: target.keys },
      JSON.stringify(message),
    );
  }
}

const provider: PushProvider =
  env.PUSH_PROVIDER === "webpush"
    ? new WebPushProvider()
    : new ConsolePushProvider();

export function sendPush(target: PushTarget, message: PushMessage) {
  return provider.send(target, message);
}
