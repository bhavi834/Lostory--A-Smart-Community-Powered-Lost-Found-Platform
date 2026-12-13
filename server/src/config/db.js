import mongoose from 'mongoose';

mongoose.set('strictQuery', true);

export async function connectDatabase(uri, options = {}) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, ...options });
  await assertTransactionsSupported();
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}

export async function pingDatabase() {
  if (mongoose.connection.readyState !== 1) return false;
  try {
    await mongoose.connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
}

// Claim approval, cancellation and recovery change several documents together and rely
// on transactions, which MongoDB only offers on replica sets (Atlas clusters always are)
// and sharded clusters. Failing at startup beats failing the first time someone approves a claim.
async function assertTransactionsSupported() {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') {
    await mongoose.disconnect();
    throw new Error(
      'MongoDB must run as a replica set so Lostory can use transactions. Use MongoDB Atlas, ' +
        'or start a local mongod with --replSet rs0 and run rs.initiate() once.',
    );
  }
}

/**
 * Runs `work(session)` in a MongoDB transaction: either every write inside it is
 * committed or none is. Pass `{ session }` to each query that belongs to the transaction.
 * Transient conflicts (e.g. two requests updating the same report) are retried by the driver.
 */
export async function withTransaction(work) {
  let result;
  await mongoose.connection.transaction(async (session) => {
    result = await work(session);
  });
  return result;
}
