import test from 'node:test';
import assert from 'node:assert/strict';
import {assertQaGuideTarget} from './qa-guide-review-policy.mjs';
const valid={MATRIVA_ENVIRONMENT:'qa',MATRIVA_STORAGE_ADAPTER:'s3',QA_DATABASE_URL:'postgresql://example.invalid/matriva_qa'};
test('QA guide transfer rejects local/production targets, missing storage and reset flags',()=>{
 assert.equal(assertQaGuideTarget(valid).pathname,'/matriva_qa');
 for(const change of [{MATRIVA_ENVIRONMENT:'production'},{MATRIVA_STORAGE_ADAPTER:'local'},{RESET_CONFIRM:'anything'},{QA_DATABASE_URL:'postgresql://example.invalid/matriva_dev'},{QA_DATABASE_URL:'postgresql://prod.example.invalid/matriva_qa'},{QA_DATABASE_URL:'not-a-url'},{QA_DATABASE_URL:'https://example.invalid/matriva_qa'}])assert.throws(()=>assertQaGuideTarget({...valid,...change}));
});
test('invalid configuration errors do not echo a credential-bearing URL',()=>{
 const sensitive='invalid://credential-that-must-not-be-logged';
 try{assertQaGuideTarget({...valid,QA_DATABASE_URL:sensitive});assert.fail('Must reject invalid target')}catch(error){assert.ok(!error.message.includes(sensitive));}
});
