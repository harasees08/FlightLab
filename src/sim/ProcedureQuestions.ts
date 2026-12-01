export interface ProcedureQuestion {
  readonly id:string;
  readonly title:string;
  readonly prompt:string;
  readonly answers:readonly [string,string,string,string];
  readonly correct:0|1|2|3;
  readonly explanations:readonly [string,string,string,string];
  readonly note:string;
}

// General aviation items follow the FAA references in docs/QUESTION-BANK.md.
// Simulator-specific items describe the implemented training rules, not POH limits.
export const PROCEDURE_QUESTIONS:readonly ProcedureQuestion[]=[
  {
    id:'final-traffic-call',title:'Make your traffic call.',
    prompt:'You are on final for Runway 36 at the non-towered FlightLab airport. Which traffic advisory is most appropriate?',
    answers:[
      'FlightLab tower, Cessna One Seven Two Foxtrot Lima, cleared to land Runway Three Six.',
      'Cessna One Seven Two Foxtrot Lima, landing on the active runway. All aircraft remain clear.',
      'FlightLab traffic, Cessna One Seven Two Foxtrot Lima, final Runway Three Six, full stop, FlightLab.',
      'FlightLab traffic, Cessna One Seven Two Foxtrot Lima, downwind Runway Three Six, FlightLab.'
    ],correct:2,
    explanations:[
      'This airport has no operating tower. Self-announce your position and intentions; do not announce a landing clearance.',
      'Name the airport, identify your aircraft, and state your actual position and runway. A self-announcement does not give you priority.',
      'Correct. Identify the airport and aircraft, give your actual position, runway and intention, then repeat the airport name.',
      'You are on final, not downwind. An accurate position report helps other pilots locate you.'
    ],note:'Fictional airport · phraseology practice'
  },
  {
    id:'published-ctaf',title:'Choose the right frequency.',
    prompt:'For traffic advisories at a non-towered airport, which frequency should you use?',
    answers:[
      'The airport’s published Common Traffic Advisory Frequency (CTAF).',
      '121.500 MHz for every arrival.',
      '122.800 MHz at every non-towered airport.',
      'Any frequency that sounds quiet.'
    ],correct:0,
    explanations:[
      'Correct. Use the published CTAF for that airport.',
      '121.500 MHz is an emergency frequency, not a universal CTAF.',
      '122.800 MHz is not every airport’s CTAF.',
      'Traffic advisories belong on the airport’s designated CTAF.'
    ],note:'Traffic awareness · radio tuning is not simulated'
  },
  {
    id:'quiet-frequency',title:'A quiet frequency.',
    prompt:'You hear no traffic calls on the published CTAF. What can you conclude?',
    answers:[
      'The airport is empty.',
      'The runway is reserved for your arrival.',
      'You no longer need to look for traffic.',
      'Radio silence does not establish that the traffic pattern is clear.'
    ],correct:3,
    explanations:[
      'An absence of calls does not prove an absence of aircraft.',
      'Silence does not reserve the runway.',
      'Keep scanning visually and making appropriate position reports.',
      'Correct. Keep looking for traffic; other aircraft may not transmit.'
    ],note:'Traffic awareness · fictional airport'
  },
  {
    id:'occupied-runway',title:'The runway is occupied.',
    prompt:'On short final, you see an aircraft still occupying the runway and cannot safely complete the landing. What is the appropriate decision?',
    answers:[
      'Continue because you announced final.',
      'Go around using the aircraft’s published procedure.',
      'Touch down beside the other aircraft.',
      'Ask the other aircraft to hurry and keep descending.'
    ],correct:1,
    explanations:[
      'A radio call does not make an unsafe landing safe.',
      'Correct. Go around rather than force an unsafe landing.',
      'Do not improvise a landing alongside another aircraft.',
      'Do not depend on another aircraft clearing in time.'
    ],note:'Approach judgment · conceptual question'
  },
  {
    id:'unstable-approach',title:'Do you continue?',
    prompt:'Close to the runway, the approach is unstable and a safe landing is no longer assured. What is the better decision?',
    answers:[
      'Force the airplane onto the runway.',
      'Ignore the instability if the centerline is visible.',
      'Make a timely go-around using the aircraft’s published procedure.',
      'Continue to avoid having to fly another approach.'
    ],correct:2,
    explanations:[
      'Forcing a touchdown does not resolve an unstable approach.',
      'Centerline visibility alone does not establish a safe approach.',
      'Correct. A go-around is the appropriate choice when landing safety is doubtful.',
      'Convenience is not a reason to continue an unsafe approach.'
    ],note:'Approach judgment · conceptual question'
  },
  {
    id:'stall-angle-of-attack',title:'What breaks the stall?',
    prompt:'An airplane has exceeded its critical angle of attack. Which aerodynamic action is essential to stall recovery?',
    answers:[
      'Reduce the angle of attack below the critical angle.',
      'Pull back harder to hold altitude.',
      'Add power without changing the angle of attack.',
      'Wait for the airspeed indicator to reach zero.'
    ],correct:0,
    explanations:[
      'Correct. Reducing angle of attack is essential; complete recovery follows the aircraft’s procedure.',
      'Increasing back pressure can sustain or deepen the stall.',
      'Power alone does not remove an excessive angle of attack.',
      'A stall depends on angle of attack, not zero airspeed.'
    ],note:'Aerodynamics · conceptual question'
  },
  {
    id:'sim-flap-guard',title:'Why won’t the flaps extend?',
    prompt:'In FlightLab, you request more flap at 90 KIAS and the command is blocked. Which training rule explains this?',
    answers:[
      'Flaps only operate with the fuel selector OFF.',
      'The flaps must be moved instantly to 40°.',
      'Flap extension is only available after touchdown.',
      'FlightLab blocks further flap extension above 85 KIAS.'
    ],correct:3,
    explanations:[
      'The fuel selector does not enable flap extension in FlightLab.',
      'FlightLab models gradual flap travel, not instant full extension.',
      'Flap commands are available airborne within the training guard.',
      'Correct. 85 KIAS is this simulator’s training guard, not a substitute for an aircraft’s published limits.'
    ],note:'FlightLab training rule · not aircraft limits'
  },
  {
    id:'sim-checklist-credit',title:'A setting is not a check.',
    prompt:'In FlightLab’s configuration challenge, you select the correct mixture using Accessible Controls. Why is the printed checklist item still unverified?',
    answers:[
      'Correct settings automatically complete the whole checklist after takeoff.',
      'Training credit also requires using the physical cockpit control and confirming the printed row.',
      'Only the radio question can complete the checklist.',
      'Checklist items can only be checked after landing.'
    ],correct:1,
    explanations:[
      'The challenge requires physical interaction and manual confirmation.',
      'Correct. The correct state, physical control use, and printed-row confirmation are separate requirements.',
      'The traffic question does not award checklist credit.',
      'The before-landing checklist is available during setup and approach.'
    ],note:'FlightLab checklist behavior'
  },
  {
    id:'sim-fuel-off',title:'Fuel is available—but not selected.',
    prompt:'In FlightLab, both tanks contain fuel, but the selector is OFF. What does the simplified engine model do?',
    answers:[
      'Automatically select BOTH.',
      'Increase power to compensate.',
      'Remove engine power because no selected fuel is available.',
      'Keep producing normal power until both tanks are empty.'
    ],correct:2,
    explanations:[
      'FlightLab does not automatically move the fuel selector.',
      'Throttle cannot compensate for fuel being selected OFF.',
      'Correct. OFF makes selected fuel availability zero, so modeled engine power is removed.',
      'Fuel in the tanks is not available to the engine with the selector OFF.'
    ],note:'FlightLab simplified engine model'
  },
  {
    id:'sim-carb-heat',title:'Carb heat and modeled power.',
    prompt:'With the other settings unchanged, what effect does carburetor heat ON have in FlightLab’s simplified engine model?',
    answers:[
      'A small modeled power reduction.',
      'A guaranteed increase in engine power.',
      'Automatic mixture cutoff.',
      'Immediate engine shutdown.'
    ],correct:0,
    explanations:[
      'Correct. FlightLab applies a small power penalty with carb heat ON; it does not simulate carburetor ice formation.',
      'Carb heat is modeled as a power penalty, not a boost.',
      'Carb heat and mixture are separate controls in FlightLab.',
      'Carb heat ON alone does not shut down the modeled engine.'
    ],note:'FlightLab simplified engine model'
  },
  {
    id:'sim-rollout',title:'Touchdown is not the finish.',
    prompt:'In FlightLab, all wheels touch down on the runway. What else is needed before the exercise can finish with a controlled landing?',
    answers:[
      'Nothing; any runway touchdown is automatically successful.',
      'Immediately reset the simulation.',
      'Leave the runway at high speed.',
      'Maintain a controlled rollout on the runway and slow to the training finish threshold.'
    ],correct:3,
    explanations:[
      'Touchdown measurements and the subsequent rollout both affect the result.',
      'Reset starts a new attempt rather than finishing this landing.',
      'A runway excursion fails the attempt.',
      'Correct. FlightLab checks touchdown quality and a slow, stable rollout; touchdown alone is not success.'
    ],note:'FlightLab landing-evaluation rules'
  }
];
