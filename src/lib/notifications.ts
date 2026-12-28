import { prisma } from "./db";

const KEY = "notifications";

export type NotificationSettings = { webhookUrl: string | null };

export async function getNotificationSettings(): Promise<NotificationSettings> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: KEY } });
    const value = (row?.value ?? {}) as { webhookUrl?: unknown };
    return { webhookUrl: typeof value.webhookUrl === "string" && value.webhookUrl ? value.webhookUrl : null };
  } catch {
    return { webhookUrl: null };
  }
}

export async function saveNotificationSettings(next: NotificationSettings): Promise<NotificationSettings> {
  await prisma.setting.upsert({
    where: { key: KEY },
    update: { value: { webhookUrl: next.webhookUrl } as never },
    create: { key: KEY, value: { webhookUrl: next.webhookUrl } as never },
  });
  return next;
}

export function isValidWebhookUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    if (!["discord.com", "discordapp.com", "canary.discord.com", "ptb.discord.com"].includes(url.hostname)) return false;
    return /^\/api\/webhooks\/\d+\/[\w-]+$/.test(url.pathname);
  } catch {
    return false;
  }
}

export function absoluteUrl(path: string): string {
  const base = (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
  return path.startsWith("http") ? path : `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export type DiscordNotification = {
  title: string;
  description?: string;
  url?: string;
  color?: number;
  fields?: { name: string; value: string; inline?: boolean }[];
};

/** Sends an embed to the configured Discord webhook. Never throws and never logs the URL. */
export async function notifyDiscord(notification: DiscordNotification): Promise<void> {
  const { webhookUrl } = await getNotificationSettings();
  if (!webhookUrl) return;
  const embed = {
    title: truncate(notification.title, 256),
    description: notification.description ? truncate(notification.description, 4096) : undefined,
    url: notification.url ? absoluteUrl(notification.url) : undefined,
    color: notification.color ?? 0x2a9d8f,
    timestamp: new Date().toISOString(),
    footer: { text: "Travel Hub" },
    fields: notification.fields?.slice(0, 25).map((f) => ({
      name: truncate(f.name, 256),
      value: truncate(f.value || "—", 1024),
      inline: !!f.inline,
    })),
  };
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "Travel Hub", embeds: [embed] }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
  } catch {
    /* notification failure must never break the action */
  }
}
