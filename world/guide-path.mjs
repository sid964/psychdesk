// Convert normalized scrolling into a camera waypoint segment.
export function guideSegment(progress,count,snap=false){
 if(!Number.isInteger(count)||count<1)throw new RangeError('At least one waypoint is required');
 const p=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0;
 const position=p*(count-1);
 if(snap){const index=Math.round(position);return {from:index,to:index,mix:0};}
 const from=Math.floor(position),to=Math.min(count-1,from+1),t=position-from;
 return {from,to,mix:t*t*(3-2*t)};
}
