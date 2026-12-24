import { jsonResponse } from '@/lib/server/http';
import { getFullState } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

// Public state endpoint: returns canteen status/settings and public menu ONLY.
// Never exposes customer profiles, phone numbers, or order records.
export async function GET() {
  try {
    const state = await getFullState();
    return jsonResponse({
      settings: state.settings,
      menu: state.menu,
      storageMode: state.storageMode
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load canteen data.' }, err.statusCode || 500);
  }
}
