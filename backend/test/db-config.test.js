import test from 'node:test';
import assert from 'node:assert/strict';
import { mongoOptions, databaseFailure } from '../src/config/db.js';
test('MongoDB address family defaults to IPv4 and supports IPv6 or automatic selection',()=>{
 assert.equal(mongoOptions({}).family,4);
 assert.equal(mongoOptions({MONGODB_IP_FAMILY:'6'}).family,6);
 assert.equal(mongoOptions({MONGODB_IP_FAMILY:'auto'}).family,undefined);
 assert.throws(()=>mongoOptions({MONGODB_IP_FAMILY:'bad'}));
 assert.equal(mongoOptions({}).serverSelectionTimeoutMS,15000);
});
test('Database diagnostics do not expose raw connection strings',()=>{
 const message=databaseFailure({code:18,message:'mongodb://private:secret@example.com authentication failed'});
 assert.match(message,/Authentication failed/);assert.doesNotMatch(message,/secret|example\.com/);
 assert.match(databaseFailure({message:'querySrv ENOTFOUND'}),/DNS/);
});
