import { AircraftStore, AircraftState } from './AircraftStore';
import { runwayLocation } from '../scene/RunwaySurface';

export const RADIO_QUESTION={
  prompt:'You are on final for Runway 36 at the non-towered FlightLab airport. Which traffic advisory is most appropriate?',
  answers:[
    'FlightLab tower, Cessna One Seven Two Foxtrot Lima, cleared to land Runway Three Six.',
    'Cessna One Seven Two Foxtrot Lima, landing on the active runway. All aircraft remain clear.',
    'FlightLab traffic, Cessna One Seven Two Foxtrot Lima, final Runway Three Six, full stop, FlightLab.',
    'FlightLab traffic, Cessna One Seven Two Foxtrot Lima, downwind Runway Three Six, FlightLab.'
  ],
  correct:2,
  explanations:[
    'This airport has no operating tower. Self-announce your position and intentions; do not announce a landing clearance.',
    'Name the airport, identify your aircraft, and state your actual position and runway. A self-announcement does not give you priority.',
    'Correct. Identify the airport and aircraft, give your actual position, runway and intention, then repeat the airport name.',
    'You are on final, not downwind. An accurate position report helps other pilots locate you.'
  ]
} as const;

// Independent training state: no changes to aerodynamics, landing classification, or radio tuning.
export class RadioCheckpoint {
  private attempt: AircraftState;
  private initialDistance:number;
  phase:'waiting'|'question'|'feedback'|'done'='waiting';
  selected:number|null=null;
  constructor(private store:AircraftStore){this.attempt=store.state;this.initialDistance=this.distance();}
  private distance(){const s=this.store.state;return Math.max(0,-runwayLocation(s.x,s.z).fromThreshold)}
  get active(){return this.phase==='question'||this.phase==='feedback'}
  tick(){
    const s=this.store.state;
    if(s!==this.attempt){this.attempt=s;this.initialDistance=this.distance();this.phase='waiting';this.selected=null;}
    if(this.active){s.paused=true;return;}
    if(this.phase!=='waiting'||s.paused||s.finished||!s.airborne||s.landing.phase!=='approach')return;
    if(this.initialDistance>200&&this.distance()<=this.initialDistance*.5){this.phase='question';s.paused=true;}
  }
  answer(index:number){if(this.phase!=='question'||!Number.isInteger(index)||index<0||index>=4)return;this.selected=index;this.phase='feedback';}
  continue(){
    if(this.phase!=='feedback')return false;
    this.phase='done';this.store.state.paused=!this.store.canResume();return true;
  }
}
