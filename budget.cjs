const assert = require("node:assert/strict"),
  fs = require("fs");
let code = fs.readFileSync("public/app.js", "utf8");
eval(
  code.slice(code.indexOf("let now"),code.indexOf("let db"))+'let db = {\n    index: 0,\n    list: [\n      {\n        name: "Friday Night Chill",\n        date: friday,\n        time: "20:00",\n        place: "Rahul’s place",\n        sample: true,\n        people: ["Rahul", "Priya", "Aman", "Simran", "Kabir", "Neha"].map(\n          (name, id) => ({\n            name,\n            id,\n            cap: [1500, 1000, 500, 1000, 0, 1000][id],\n            status: "Going",\n          }),\n        ),\n        expenses: [\n          { name: "Pizza & snacks", cost: 1800, who: 0, paid: true },\n          { name: "Cold drinks", cost: 600, who: 1, paid: true },\n          { name: "Dinner", cost: 1500, who: 2 },\n          { name: "Cab home", cost: 400, who: 3 },\n        ],\n        tasks: [\n          "Book the food delivery",\n          "Bring cups & ice",\n          "Make a playlist",\n          "Arrange rides home",\n          "Clean up together",\n        ].map((name, i) => ({ name, who: [0, 1, 4, 3, -1][i], done: i === 0 })),\n      },\n    ],\n  },\n  local = true;\n'+code.slice(code.indexOf("let p,"), code.indexOf("const date =")) +
    code.slice(
      code.indexOf("function transfers"),
      code.indexOf("function modal"),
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
