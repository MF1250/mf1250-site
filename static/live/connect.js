/* Team phone setup. The team's code is after the # in the address, so it never reaches server logs. */
{
'use strict';
const $=id=>document.getElementById(id);
const code=location.hash.slice(1),api=location.origin+'/api/track';
const check=$('connectCheck'),app=$('connectApp');
const say=(text,good=false)=>{check.textContent=text;check.classList.toggle('good',good)};
if(!/^[0-9a-f]{16}$/.test(code)){
  $('connectIntro').textContent="This page needs your team's private link. Ask the organizers for your code to scan.";
  app.hidden=true;say('No team code in this link.');
}else{
  /* Every 30 seconds while moving, every 5 minutes while parked. distance and angle are 0
     because the app sends a point when ANY of its limits is passed. */
  app.href='org.traccar.client://config?'+new URLSearchParams({url:api,id:code,accuracy:'highest',interval:30,distance:0,angle:0,heartbeat:300,buffer:true,stop_detection:true,wakelock:true});
  const look=async()=>{
    try{
      const r=await fetch(`${api}?id=${code}`),d=await r.json();
      if(!r.ok){say(r.status===403?'This team code is not recognized. Ask the organizers for a new one.':d.error);return}
      $('connectTeam').textContent=`Connect ${d.team}`;
      if(!d.received){say('Nothing received today yet. With the app on and cell service, this changes within a few minutes.');return}
      const min=Math.round((d.now-d.received)/60);
      say(`Working. Last location received ${min<1?'just now':min===1?'1 minute ago':min+' minutes ago'}.`,min<10);
    }catch{say("Can't reach the site. Check your cell service.")}
  };
  look();setInterval(()=>{if(!document.hidden)look()},15000);
}
}
