require('dotenv').config();
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

const mongoServers = [];

async function createTestServer() {
  const dbPath = require('fs').mkdtempSync(
    require('path').join(require('os').tmpdir(), 'mms-')
  );
  const mongoServer = await MongoMemoryServer.create({
    instance: {
      storageEngine: 'wiredTiger',
      dbPath,
    },
  });
  mongoServers.push({ server: mongoServer, dbPath });
  return mongoServer;
}

async function connectToMemoryServer() {
  const mongoServer = await createTestServer();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}

async function disconnectFromMemoryServer() {
  await mongoose.disconnect();
  for (const { server, dbPath } of mongoServers) {
    try { await server.stop(); } catch {}
    try { require('fs').rmSync(dbPath, { recursive: true, force: true }); } catch {}
  }
  mongoServers.length = 0;
}

module.exports = { createTestServer, connectToMemoryServer, disconnectFromMemoryServer };
