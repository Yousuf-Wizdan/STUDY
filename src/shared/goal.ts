export function dailyGoalProgress(studiedMs:number, goalMinutes:number){
  const starCount=goalMinutes>0?Math.min(12,Math.ceil(goalMinutes/60)):0
  const completed=Math.max(0,Math.min(studiedMs,goalMinutes*60000))
  const earned=starCount>0?Math.min(starCount,Math.floor((completed*starCount)/(goalMinutes*60000))):0
  return {starCount,earned,completed}
}
