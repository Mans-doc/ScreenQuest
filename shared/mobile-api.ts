// Portable contracts: no Next.js, Prisma, Node APIs, or credentials may be imported by Expo.
export type MobileRole = 'parent' | 'child' | 'admin';
export type ChildProfile = {id:string;parentCode:string;childName:string;childGrade:number;currentDay:number;connected:boolean};
export type Me = {role:'parent';name:string;children:ChildProfile[]} | {role:'child';code:string;childName:string} | {role:'admin'};
export type PairingInvite = {pairingCode:string;expiresAt:string;parentCode:string;childName:string};
export type Question = {id:string;subject:'Math'|'English';prompt:string;options:string[]};
export type FamilyView = {
  canManage:boolean;
  family:{controlsEnabled:boolean;childName:string;parentName:string;childGrade:number;currentDay:number;wtpCommitted:boolean;wtpPlan:string|null;baselineConflictsPerWeek:number};
  today:{earnedMinutes:number;sessionEndsAt:string|null;passcode:string|null};
  submissions:{id:string;type:string;status:string;score:number|null;dayNumber:number;rewardMinutes:number}[];
  log:{conflictFreeExit:boolean;parentBypassed:boolean;checkedInAt:string|null}|null;
  passcodes:{dayNumber:number;passcode:string}[];
  quiz:Question[];
};
export type QuizResult={score:number;passed:boolean;explanations:string[];rewardMinutes?:number};
export type ControlledApp={id:string;name:string;type:'app'|'category'|'webDomain'};
export type DeviceControl={id:string;name:string;platform:'android'|'ios';apps:ControlledApp[];selected:ControlledApp[];selectionData:string;enforcementState:string;appliedRevision:number;lastSeenAt:string};
export type ControlState={mode:'QUIZ'|'PARENT_REVIEW';enabled:boolean;title:string;rewardMinutes:number;revision:number;sessionEndsAt:string|null;devices:DeviceControl[];attempts:{id:string;title:string;rewardMinutes:number;submittedAt:string}[]};
