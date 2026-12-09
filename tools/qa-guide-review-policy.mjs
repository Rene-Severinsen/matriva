import assert from 'node:assert/strict';
export function assertQaGuideTarget(environment) {
 assert.equal(environment.MATRIVA_ENVIRONMENT,'qa','Guide transfer requires QA.');
 assert.equal(environment.MATRIVA_STORAGE_ADAPTER,'s3','Guide transfer requires private QA S3.');
 assert.ok(!environment.RESET_CONFIRM,'Guide transfer never accepts a reset confirmation.');
 let url;try{url=new URL(environment.QA_DATABASE_URL)}catch{throw new Error('QA_DATABASE_URL is missing or invalid.');}
 assert.ok(['postgresql:','postgres:'].includes(url.protocol)&&url.pathname==='/matriva_qa'&&!/prod|production|live/i.test(url.hostname),'Guide transfer requires the exact matriva_qa database on a non-production host.');
 return url;
}
