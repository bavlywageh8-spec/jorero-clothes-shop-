// Entry point for the Supabase Edge Function named "api".
// scripts/build-edge.mjs bundles this file and server.ts into supabase/functions/api/index.ts
import { createEdgeApp } from '../../server.ts';

const app = await createEdgeApp();
app.listen(8000);
