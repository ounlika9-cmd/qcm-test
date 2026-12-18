import { app, ensureReady } from './app.js';

const PORT = Number(process.env.PORT || 3001);

ensureReady()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`==================================================`);
      console.log(` Khmer QCM Server កំពុងដំណើរការលើ http://localhost:${PORT}`);
      console.log(` Admin default login: admin / admin123`);
      console.log(`==================================================`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
