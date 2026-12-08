import test from 'node:test';
import assert from 'node:assert/strict';
import {isBudgetPrice,budgetPlans,lowestAdvertisedPlan} from '../src/lib/him-budget-plans.mjs';
import {selectBorderingDestinations} from '../src/lib/him-contextual-links.mjs';
test('budget selection rejects missing, zero, negative, strings and nonfinite values; includes $50',()=>{
 for(const v of [null,undefined,0,-5,'30',NaN,Infinity,50.01])assert.equal(isBudgetPrice(v),false);
 for(const v of [19.99,50])assert.equal(isBudgetPrice(v),true);
 const provider={slug:'sample',plans:[{promoPrice:null},{promoPrice:50,speed:500},{promoPrice:30,speed:100}]};
 assert.deepEqual(budgetPlans([provider]).map(x=>[x.plan.promoPrice,x.plan.speed]),[[30,100],[50,500]]);
});
test('nearby links deduplicate canonical guides, sum actual ZIP edges, exclude parent and cap six',()=>{
 const row=(zip,guidePath,count)=>({zip,guidePath,count});
 const rows=[row('10001','/city-a',2),row('10002','/city-a',3),row('10003','/city-b',4),row('10004','/parent',99),row('10005',null,99)];
 const selected=selectBorderingDestinations(rows,{exclude:['/parent']});
 assert.deepEqual(selected.map(x=>[x.zip,x.guidePath,x.sharedZipEdges]),[['10002','/city-a',5],['10003','/city-b',4],['10005',null,99]]);
 assert.equal(selectBorderingDestinations(Array.from({length:10},(_,i)=>row(String(i),'/city-'+i,1)),{limit:20}).length,6);
 assert.deepEqual(selectBorderingDestinations([],{}),[]);
});

test('state ceiling and exact published offer without regular-price fallback',()=>{
 const p={plans:[{promoPrice:null,price:20},{promoPrice:54,speed:300,priceScope:'published-guide'},{promoPrice:29,speed:100,priceScope:'select-market'}]};
 assert.equal(budgetPlans([p],55).length,2);
 assert.equal(budgetPlans([p],50).length,1);
 assert.equal(lowestAdvertisedPlan(p).speed,300);
 assert.equal(lowestAdvertisedPlan({plans:[{promoPrice:null,price:20}]}),null);
});
