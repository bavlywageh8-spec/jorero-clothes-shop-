import firebaseConfig from '../../firebase-applet-config.json';

export interface VerifiedSocialUser {
  uid: string;
  email?: string;
  name?: string;
}

/**
 * Checks a Google/Apple sign-in token with Firebase's public REST API.
 * This replaces firebase-admin, so it also works on Supabase Edge Functions.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedSocialUser> {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!res.ok) throw new Error('Invalid social sign-in token.');
  const data = (await res.json()) as {
    users?: Array<{ localId?: string; email?: string; displayName?: string }>;
  };
  const user = data.users?.[0];
  if (!user?.localId) throw new Error('Invalid social sign-in token.');
  return { uid: user.localId, email: user.email, name: user.displayName };
}
