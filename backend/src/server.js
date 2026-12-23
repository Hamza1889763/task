const { createApp } = require('./app');
const { createPgStore } = require('./db');

const PORT = Number(process.env.PORT || 5000);
const app = createApp(createPgStore());

app.listen(PORT, () => {
  console.log(`TaskBoard API listening on port ${PORT}`);
});
