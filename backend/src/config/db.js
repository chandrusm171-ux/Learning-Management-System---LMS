import mongoose from 'mongoose';

// IPv4 is the default for Atlas networks affected by IPv6/NAT64 routing.
// Override with auto or 6 if the host has working IPv6-only connectivity.
export function mongoOptions(env = process.env) {
  const family = env.MONGODB_IP_FAMILY?.trim().toLowerCase() || '4';
  if (!['4', '6', 'auto'].includes(family)) throw new Error('MONGODB_IP_FAMILY must be 4, 6 or auto');
  return {
    ...(family === 'auto' ? {} : { family: Number(family) }),
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 10000,
  };
}

export function databaseFailure(error) {
  // Do not log the URI or raw provider errors, which may contain credentials.
  const detail = String(error?.message || '');
  if (error?.code === 18 || /authentication failed|bad auth/i.test(detail)) return 'Authentication failed. Check the Atlas database user, password and URL encoding.';
  if (/querySrv|ENOTFOUND|EAI_AGAIN|ECONNREFUSED.*DNS/i.test(detail)) return 'DNS lookup failed. Check the Atlas connection string, DNS resolver and internet connection.';
  if (/certificate|TLS|SSL/i.test(detail)) return 'TLS connection failed. Check system time, trusted certificates and network filtering; do not disable TLS verification.';
  if (/MONGODB_IP_FAMILY/i.test(detail)) return 'MONGODB_IP_FAMILY must be 4, 6 or auto.';
  if (!process.env.MONGODB_URI) return 'Set MONGODB_URI in backend/.env.';
  return 'Database unreachable or connection closed. Check Atlas cluster status, your current public IP in Network Access, outbound TCP 27017, and DNS/VPN. Try MONGODB_IP_FAMILY=auto on IPv6-only networks.';
}

export async function connectDB() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  const conn = await mongoose.connect(process.env.MONGODB_URI, mongoOptions());
  console.log('MongoDB connected');
  return conn;
}
