import test from 'node:test';
import assert from 'node:assert/strict';
import {confirmReceipt} from '../lib/receipt-core.mjs';
const url='https://script.google.com/macros/s/TEST_ENDPOINT/exec',payload={order_ref:'IA-TEST-REFERENCE'};
for(const [name,body,want] of [['legacy receipt',{status:'ok'},'acknowledged'],['matching reference',{status:'ok',order_ref:payload.order_ref},'acknowledged'],['wrong reference',{status:'ok',order_ref:'different'},'unconfirmed'],['validation failure',{status:'error',code:'validation_failed'},'not_sent'],['receiver busy',{status:'error',code:'receiver_busy'},'not_sent'],['receiver failure',{status:'error',code:'receiver_unavailable'},'unconfirmed']])test(name,async()=>{let calls=0;const got=await confirmReceipt(url,payload,async()=>{calls++;return new Response(JSON.stringify(body),{status:200})});assert.equal(got.status,want);assert.equal(calls,1);if(want==='acknowledged')assert.equal(got.order_ref,payload.order_ref);});
test('network failure is not retried',async()=>{let calls=0;const got=await confirmReceipt(url,payload,async()=>{calls++;throw Error('timeout')});assert.equal(got.status,'unconfirmed');assert.equal(calls,1);});
test('invalid endpoint is rejected',async()=>{assert.equal((await confirmReceipt('https://example.com',payload)).status,'not_sent');});
