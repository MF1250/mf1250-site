/* Pretend teams for /live/?demo. The routes are made up and are not suggestions. */
window.MF1250_DEMO=day=>{
  const days=[1,2,3,4].map(n=>({date:`2027-05-${11+n}`,label:`Day ${n}`,number:n}));
  const n=(days.find(d=>d.date===day)??days[0]).number;
  const ends=[[-111.187,45.727],[-113.236,45.375],[-113.63,46.947],[-113.707,47.621],[-111.187,45.727]];
  const cars=['Chevy Suburban','Chevy Tahoe','Pontiac Aztek','Chrysler Pacifica','Toyota Corolla','Ford Crown Victoria','Dodge Dakota','Ford Ranger','Ford Thunderbird','Jeep Cherokee'];
  const asOf=Date.parse(`${days[n-1].date}T15:00:00-06:00`)/1000;
  let seed=n*97;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const teams=cars.map((car,i)=>{
    const [a,b]=[ends[n-1],ends[n]],share=i===7?.35:.5+rnd()*.35,bend=(i-4.5)*.17,trail=[];
    const wob=[rnd()*6,rnd()*6,.03+rnd()*.05];
    for(let k=0;k<=160*share;k++){
      const f=k/160,s=Math.sin(Math.PI*f),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
      const off=bend*s*1.6+wob[2]*(Math.sin(f*31+wob[0])+Math.sin(f*67+wob[1])*.6)*Math.min(1,s*3);
      trail.push([+(a[0]+dx*f-dy/len*off*1.4).toFixed(4),+(a[1]+dy*f+dx/len*off).toFixed(4)]);
    }
    const cut=i===3?[trail.slice(0,40),trail.slice(52)]:[trail];
    const reached=['E','M','H'].filter(()=>rnd()<.35).map(c=>`${n}-${c}`);
    return {no:i+1,team:`Pretend Team ${i+1}`,vehicle:car,miles:Math.round(290*share),passed:reached,trail:cut,
      last:{t:asOf-(i===7?5400:i===2?2100:Math.round(rnd()*400)),ll:trail.at(-1)}};
  });
  return {day:days[n-1].date,today:days[n-1].date,asOf,now:asOf,delay:0,days,started:true,teams};
};
