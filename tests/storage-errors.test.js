import test from 'node:test';
import assert from 'node:assert/strict';
import { storageError,errorDiagnostics } from '../lib/storage-errors.js';
import { failure } from '../lib/http.js';

test('storage failures distinguish configuration, credentials, permission, DNS and network',()=>{
 const cases=[
  [{message:'DATABASE_NOT_CONFIGURED'},'DB_CONFIG'],
  [{name:'MongoInvalidArgumentError'},'DB_CONFIG'],
  [{name:'MongoServerError',code:73},'DB_CONFIG'],
  [{name:'MongoParseError'},'DB_URI'],
  [{name:'MongoServerError',code:18},'DB_AUTH'],
  [{name:'MongoServerError',code:8000,message:'bad auth : authentication failed'},'DB_AUTH'],
  [{code:13},'DB_PERMISSION'],
  [{code:'ENOTFOUND'},'DB_DNS'],
  [{name:'MongoServerSelectionError'},'DB_NETWORK'],
  [{code:'ECONNRESET'},'DB_NETWORK'],
  [new Error('unexpected'),'STORAGE_ERROR']
 ];
 for(const [error,code] of cases)assert.equal(storageError(error).code,code);
});
test('nested Mongo topology errors retain specific cause without leaking secrets',()=>{
 const secret='mongodb+srv://private-user:private-password@private-host/';
 const error={name:'MongoServerSelectionError',message:secret,reason:{servers:new Map([['private-host',{error:{code:18,message:secret}}]])}};
 assert.equal(storageError(error).code,'DB_AUTH');
 assert(!JSON.stringify(storageError(error)).includes('private-'));
 error.reason.servers.get('private-host').error={cause:{code:'ENOTFOUND',message:secret}};
 assert.equal(storageError(error).code,'DB_DNS');
 error.cause=error;assert.equal(storageError(error).code,'DB_DNS');
});
test('HTTP failures log only fixed category and matching reference, not driver data',async t=>{
 const log=t.mock.method(console,'error',()=>{});
 const response=failure({code:18,message:'mongodb://user:secret@host/',stack:'private stack'},'login.connect');
 const body=await response.json();assert.equal(response.status,503);assert.equal(body.code,'DB_AUTH');assert(body.error.includes(body.reference));
 assert.deepEqual(JSON.parse(log.mock.calls[0].arguments[1]),{code:'DB_AUTH',reference:body.reference,stage:'login.connect',details:[{type:'UnclassifiedError',driverCode:18}]});
 assert(!JSON.stringify(body).includes('secret'));assert(!JSON.stringify(log.mock.calls[0].arguments).includes('private stack'));
 assert.equal(failure(new SyntaxError('bad JSON')).status,400);assert.equal(failure(new Error('BODY_TOO_LARGE')).status,413);
 assert.equal(log.mock.callCount(),1);
});
test('diagnostics retain safe error types and database codes without private properties',()=>{
 const secret='private-credential',error={name:secret,code:secret,message:secret,stack:secret,cause:{name:'MongoServerError',code:11000,message:secret}};
 error.reason=error;
 assert.deepEqual(errorDiagnostics(error),[{type:'UnclassifiedError'},{type:'MongoServerError',driverCode:11000}]);
 assert(!JSON.stringify(errorDiagnostics(error)).includes(secret));
 assert.equal(storageError(new TypeError('bad type')).code,'STORAGE_ERROR');
 assert(!storageError(new TypeError('bad type')).message.includes('penyimpanan'));
});
