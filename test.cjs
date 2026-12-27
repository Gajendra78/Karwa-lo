const assert = require("node:assert/strict"),
  fs = require("fs");
let code = fs.readFileSync("app.js", "utf8");
eval(
  code.slice(code.indexOf("let now"), code.indexOf("function save")) +
    code.slice(
      code.indexOf("function transfers"),
      code.indexOf("function settle"),
    ) +
    `
calc()
assert.equal(cap,5000);assert.equal(spent,2400);assert.equal(shares[4],0)
p.people[0].status='Cancelled';calc();assert.equal(cap,3500);assert.equal(balances[0].v,1800);assert(total>cap)
for(let i=0;i<10000;i++){
 p.people.forEach((x,j)=>{x.cap=(i*(j+1)*43)%1300;x.status=(i>>j)&1?'Going':'Maybe'})
 p.expenses[0].cost=i%4000;calc()
 assert.equal(sum(Object.values(shares),v=>v),Math.min(cap,spent))
 going.forEach(x=>assert(shares[x.id]>=0&&shares[x.id]<=x.cap))
 if(cap>=spent){for(let [a,b,v] of transfers(balances)){balances[a].v+=v;balances[b].v-=v}assert(balances.every(x=>x.v===0))}
}
console.log('10000 scenarios passed')
`,
);
