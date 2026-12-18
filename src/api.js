import { offlineBriefs } from '../shared/brief.js';

// Asks the Fourfold server for four options. If there is no server (for example the
// hosted demo), builds them in the browser so the user still sees four designs.
export async function requestOptions({ business, referenceUrls = [], designNotes = '', designImage = null }) {
  try {
    const res = await fetch(new URL('api/options', document.baseURI), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ business, referenceUrls, designNotes, designImage }),
    });
    const data = await res.json();
    if (res.status === 400) throw Object.assign(new Error(data.error), { userError: true });
    if (!res.ok) throw new Error(data.error || 'Server error');
    return data;
  } catch (err) {
    if (err.userError) throw err;
    return {
      briefs: offlineBriefs(business || {}),
      provider: 'offline',
      notes: ['Demo mode: no server is connected, so these options were made in your browser without AI or reference reading.'],
      references: [],
    };
  }
}
