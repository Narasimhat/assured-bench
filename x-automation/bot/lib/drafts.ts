export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type DraftKind = "post" | "action";

export type DraftStatus = "pending" | "published" | "rejected";

export type PostPayload = {
  text: string;
  replyToPostId?: string;
  quotePostId?: string;
};

export type ActionPayload = {
  tool: string;
  arguments: { [key: string]: JsonValue };
};

export type DraftRecord = {
  id: string;
  kind: DraftKind;
  title: string;
  rationale: string;
  status: DraftStatus;
  createdAt: string;
  updatedAt: string;
  sessionId: string;
  payload: PostPayload | ActionPayload;
  result?: JsonValue;
};

const INDEX_KEY = "x-drafts:index";

export function draftKey(id: string): string {
  return `x-drafts:item:${id}`;
}

export function indexKey(): string {
  return INDEX_KEY;
}

export function newDraftId(): string {
  return `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function confirmPhraseFor(id: string): string {
  return `PUBLISH ${id}`;
}

export function asJson(value: DraftRecord): { [key: string]: JsonValue } {
  return JSON.parse(JSON.stringify(value)) as { [key: string]: JsonValue };
}
