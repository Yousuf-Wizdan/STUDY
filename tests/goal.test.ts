import { describe, expect, it } from 'vitest'
import { dailyGoalProgress } from '../src/shared/goal'

describe('dailyGoalProgress',()=>{
  it('returns zero stars when daily goal is zero or negative',()=>{
    expect(dailyGoalProgress(3600000,0)).toEqual({starCount:0,earned:0,completed:0})
    expect(dailyGoalProgress(3600000,-30)).toEqual({starCount:0,earned:0,completed:0})
  })
  it('clamps negative studied time to zero',()=>{
    expect(dailyGoalProgress(-5000,60)).toEqual({starCount:1,earned:0,completed:0})
  })
  it('lights all stars at exact non-hour targets like 30 and 90 minutes',()=>{
    expect(dailyGoalProgress(29*60000,30)).toEqual({starCount:1,earned:0,completed:29*60000})
    expect(dailyGoalProgress(30*60000,30)).toEqual({starCount:1,earned:1,completed:30*60000})
    expect(dailyGoalProgress(44*60000,90)).toEqual({starCount:2,earned:0,completed:44*60000})
    expect(dailyGoalProgress(45*60000,90)).toEqual({starCount:2,earned:1,completed:45*60000})
    expect(dailyGoalProgress(90*60000,90)).toEqual({starCount:2,earned:2,completed:90*60000})
  })
  it('caps stars at 12 for 13-24h goals and does not fill all stars at 12h',()=>{
    expect(dailyGoalProgress(12*3600000,18*60)).toEqual({starCount:12,earned:8,completed:12*3600000})
    expect(dailyGoalProgress(18*3600000,18*60)).toEqual({starCount:12,earned:12,completed:18*3600000})
    expect(dailyGoalProgress(12*3600000,24*60)).toEqual({starCount:12,earned:6,completed:12*3600000})
    expect(dailyGoalProgress(24*3600000,24*60)).toEqual({starCount:12,earned:12,completed:24*3600000})
  })
  it('caps completed time and earned stars when studied time exceeds the goal',()=>{
    expect(dailyGoalProgress(150*60000,90)).toEqual({starCount:2,earned:2,completed:90*60000})
  })
})
