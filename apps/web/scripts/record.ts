/**
 * Saves a conversation up to the approval request, one view per step:
 * API_URL=http://localhost:4000 npm run record
 */
import { writeFile } from 'node:fs/promises';
import type { ConversationView, Language } from '@nordwarm/contracts';

const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

const messages: Record<Language, string> = {
  en: 'My heating is off and shows an error.',
  de: 'Meine Heizung ist aus und zeigt einen Fehler an.',
};

async function post(path: string, body: object = {}): Promise<ConversationView> {
  const response = await fetch(`${apiUrl}/conversations${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json() as Promise<ConversationView>;
}

const visible = (view: ConversationView) => JSON.stringify({ ...view, trace: [] });

for (const [language, message] of Object.entries(messages)) {
  let view = await post('', { language, message });
  const frames = [view];
  while (view.needsAdvance) {
    view = await post(`/${view.id}/advance`);
    // Steps that change nothing a visitor can see would look like a stuck recording.
    if (visible(view) !== visible(frames.at(-1)!)) frames.push(view);
  }
  const file = new URL(`../src/conversation/recordings/${language}.json`, import.meta.url);
  await writeFile(file, `${JSON.stringify(frames, null, 2)}\n`);
}
