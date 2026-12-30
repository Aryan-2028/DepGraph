import { createApp } from './app.js';
import { serverEnv } from './config/env.js';

const app = createApp();

app.listen(serverEnv.port, () => {
  console.log(`DepGraph server listening on http://localhost:${serverEnv.port}`);
});
