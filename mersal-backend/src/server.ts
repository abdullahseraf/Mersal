import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  console.log(`🚀 Mersal Backend listening on http://localhost:${env.port}`);
});
